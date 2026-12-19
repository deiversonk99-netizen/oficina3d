import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Atribuicao, ModeloBase } from './models'
import { dividirMalha, type Limites } from './segment'
import { gerarCarro } from './procedural'

export type InfoPeca = { parte: string | null; chave: string; ponto: [number, number, number] }
export type Marcador = { id: string; rotulo: string; ponto: [number, number, number]; cor: string }
export type NomeVista = 'frente' | 'traseira' | 'esquerda' | 'direita' | 'tres_quartos' | 'tres_quartos_tras' | 'topo'

const AZUL = new THREE.Color('#2f7bf5')
const cacheGltf = new Map<string, Promise<GLTF>>()

function carregarGltf(url: string) {
  let p = cacheGltf.get(url)
  if (!p) {
    const loader = new GLTFLoader()
    loader.setMeshoptDecoder(MeshoptDecoder)
    p = loader.loadAsync(url)
    p.catch(() => cacheGltf.delete(url))
    cacheGltf.set(url, p)
  }
  return p
}

type MatInfo = { mat: THREE.MeshStandardMaterial; cor: THREE.Color; emissivo: THREE.Color; intensidade: number }

/** Cor estável por peça, para a visualização da segmentação no mapeador. */
function corDaPeca(id: string) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return new THREE.Color().setHSL((h % 360) / 360, 0.75, 0.55)
}

export class CarViewer {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100)
  readonly controls: OrbitControls
  private container: HTMLElement
  private overlay: HTMLDivElement
  private raiz = new THREE.Group()
  private clicaveis: THREE.Mesh[] = []
  private todas: THREE.Mesh[] = []
  private porParte = new Map<string, MatInfo[]>()
  private porChave = new Map<string, MatInfo[]>()
  private pintura: MatInfo[] = []
  private estados: Record<string, string> = {}
  private selecionada: string | null = null
  private hover: string | null = null
  private modoChave = false
  private segmentacao = false
  private marcadores: Marcador[] = []
  private elMarcadores = new Map<string, HTMLDivElement>()
  private raycaster = new THREE.Raycaster()
  private ndc = new THREE.Vector2()
  private sujo = true
  private animando = 0
  private distancia = 7
  private alvo = new THREE.Vector3(0, 0.5, 0)
  private ro: ResizeObserver
  private downPos: { x: number; y: number; t: number } | null = null
  private pendenteMove: PointerEvent | null = null
  private carregamento = 0
  onClick?: (info: InfoPeca) => void
  onHover?: (info: InfoPeca | null, x: number, y: number) => void

  constructor(container: HTMLElement) {
    this.container = container
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(this.renderer.domElement)
    this.overlay = document.createElement('div')
    this.overlay.className = 'viewer-overlay'
    container.appendChild(this.overlay)

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()
    const sol = new THREE.DirectionalLight(0xffffff, 1.2)
    sol.position.set(3, 6, 4)
    this.scene.add(sol, new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.5))
    this.scene.add(this.raiz)
    this.scene.add(this.criarSombra())

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.maxPolarAngle = Math.PI * 0.49
    this.controls.minDistance = 2.5
    this.controls.maxDistance = 14
    this.controls.enablePan = false
    this.controls.autoRotateSpeed = 1.2
    this.controls.addEventListener('change', () => (this.sujo = true))

    const el = this.renderer.domElement
    el.addEventListener('pointerdown', this.aoPressionar)
    el.addEventListener('pointerup', this.aoSoltar)
    el.addEventListener('pointermove', (e) => (this.pendenteMove = e))
    el.addEventListener('pointerleave', () => this.definirHover(null, 0, 0))

    this.ro = new ResizeObserver(() => this.redimensionar())
    this.ro.observe(container)
    this.redimensionar()
    this.vista('tres_quartos', false)
    const loop = () => {
      this.animando = requestAnimationFrame(loop)
      if (this.pendenteMove) {
        const e = this.pendenteMove
        this.pendenteMove = null
        if (e.buttons === 0) {
          const info = this.pick(e.clientX, e.clientY)
          this.definirHover(info, e.clientX, e.clientY)
        }
      }
      const mudou = this.controls.update()
      if (mudou || this.sujo) {
        this.sujo = false
        this.renderer.render(this.scene, this.camera)
        this.atualizarMarcadores()
      }
    }
    loop()
  }

  private criarSombra() {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(0,0,0,0.55)')
    grad.addColorStop(0.6, 'rgba(0,0,0,0.25)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
    const tex = new THREE.CanvasTexture(c)
    const plano = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
    )
    plano.rotation.x = -Math.PI / 2
    plano.position.y = 0.002
    plano.scale.set(3.2, 5.6, 1)
    plano.name = '__sombra'
    return plano
  }

  private redimensionar() {
    const w = this.container.clientWidth || 1
    const h = this.container.clientHeight || 1
    this.renderer.setSize(w, h, false)
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.sujo = true
  }

  /** Carrega um modelo-base, aplica o mapa de peças (com ajustes do usuário) e a cor do carro. */
  async carregar(modelo: ModeloBase, ajustes: Record<string, Atribuicao>, cor?: string) {
    const meu = ++this.carregamento
    let cena: THREE.Object3D
    if (modelo.gerador) {
      cena = gerarCarro(modelo.gerador)
    } else {
      const gltf = await carregarGltf(modelo.url!)
      if (meu !== this.carregamento) return
      cena = gltf.scene.clone(true)
    }
    this.limparModelo()

    // Orienta o carro: frente para +Z, centro no meio e rodas no chão.
    const frente = new THREE.Vector3(...modelo.frente).normalize()
    const ang = Math.atan2(frente.x, frente.z)
    cena.rotation.y = -ang
    cena.updateMatrixWorld(true)
    const caixa = new THREE.Box3().setFromObject(cena)
    const centro = caixa.getCenter(new THREE.Vector3())
    cena.position.set(-centro.x, -caixa.min.y, -centro.z)
    cena.updateMatrixWorld(true)
    caixa.setFromObject(cena)
    const lim: Limites = { min: caixa.min.clone(), max: caixa.max.clone(), centro: caixa.getCenter(new THREE.Vector3()) }
    const tam = caixa.getSize(new THREE.Vector3())
    this.distancia = Math.max(tam.z, tam.x) * 1.95
    this.alvo.set(0, tam.y * 0.42, 0)

    const mapa = { ...modelo.mapa, ...ajustes }
    const malhas: THREE.Mesh[] = []
    cena.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) malhas.push(o as THREE.Mesh)
    })

    for (const mesh of malhas) {
      let chave = ''
      let atrib: Atribuicao | undefined
      for (let o: THREE.Object3D | null = mesh; o && o !== cena; o = o.parent) {
        if (o.name && mapa[o.name] !== undefined) {
          chave = o.name
          atrib = mapa[o.name]
          break
        }
        if (o.userData.parte) {
          chave = o.name
          atrib = o.userData.parte as string
          break
        }
        if (!chave && o.name) chave = o.name
      }
      if (!chave) chave = '(sem nome)'
      if (atrib === undefined) atrib = modelo.padrao
      const material = mesh.material
      if (Array.isArray(material)) {
        mesh.userData = { chave, parte: null }
        continue
      }

      if (atrib === 'auto' || atrib.startsWith('lado:')) {
        const partes = dividirMalha(mesh, atrib, lim)
        const pai = mesh.parent!
        for (const [parte, geo] of partes) {
          const sub = new THREE.Mesh(geo, material)
          sub.name = `${mesh.name}#${parte}`
          sub.position.copy(mesh.position)
          sub.quaternion.copy(mesh.quaternion)
          sub.scale.copy(mesh.scale)
          this.prepararMalha(sub, chave, parte, modelo)
          pai.add(sub)
        }
        pai.remove(mesh)
      } else if (atrib === 'ignorar') {
        this.prepararMalha(mesh, chave, null, modelo)
      } else {
        this.prepararMalha(mesh, chave, atrib, modelo)
      }
    }

    this.raiz.add(cena)
    if (cor) this.definirCor(cor)
    this.aplicarCores()
    this.vista('tres_quartos', false)
    this.sujo = true
  }

  private prepararMalha(mesh: THREE.Mesh, chave: string, parte: string | null, modelo: ModeloBase) {
    const base = mesh.material as THREE.MeshStandardMaterial
    const mat = base.clone()
    mesh.material = mat
    const info: MatInfo = {
      mat,
      cor: mat.color ? mat.color.clone() : new THREE.Color(1, 1, 1),
      emissivo: mat.emissive ? mat.emissive.clone() : new THREE.Color(0, 0, 0),
      intensidade: mat.emissiveIntensity ?? 1,
    }
    if (modelo.materialPintura.test(base.name || '')) this.pintura.push(info)
    mesh.userData = { chave, parte }
    this.todas.push(mesh)
    const lc = this.porChave.get(chave) ?? []
    lc.push(info)
    this.porChave.set(chave, lc)
    if (parte) {
      this.clicaveis.push(mesh)
      const lp = this.porParte.get(parte) ?? []
      lp.push(info)
      this.porParte.set(parte, lp)
    }
  }

  private limparModelo() {
    for (const c of [...this.raiz.children]) {
      this.raiz.remove(c)
      c.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.isMesh) {
          const mat = m.material as THREE.Material
          mat.dispose?.()
          if (m.name.includes('#') || c.userData.gerado) m.geometry.dispose()
        }
      })
    }
    this.clicaveis = []
    this.todas = []
    this.porParte.clear()
    this.porChave.clear()
    this.pintura = []
    this.hover = null
  }

  definirCor(hex: string) {
    const c = new THREE.Color(hex)
    for (const p of this.pintura) p.cor.copy(c)
    this.aplicarCores()
  }

  /** Cor por peça (avarias). Chave = id da peça, valor = cor CSS. */
  definirEstados(estados: Record<string, string>) {
    this.estados = estados
    this.aplicarCores()
  }

  definirSelecionada(chaveOuParte: string | null) {
    this.selecionada = chaveOuParte
    this.aplicarCores()
  }

  /** No mapeador o destaque é por objeto do arquivo (chave), não por peça. */
  definirModoChave(v: boolean) {
    this.modoChave = v
    this.aplicarCores()
  }

  definirSegmentacao(v: boolean) {
    this.segmentacao = v
    this.aplicarCores()
  }

  definirAutoGiro(v: boolean) {
    this.controls.autoRotate = v
  }

  definirMarcadores(m: Marcador[]) {
    this.marcadores = m
    const ids = new Set(m.map((x) => x.id))
    for (const [id, el] of this.elMarcadores) {
      if (!ids.has(id)) {
        el.remove()
        this.elMarcadores.delete(id)
      }
    }
    for (const mk of m) {
      let el = this.elMarcadores.get(mk.id)
      if (!el) {
        el = document.createElement('div')
        el.className = 'viewer-marker'
        this.overlay.appendChild(el)
        this.elMarcadores.set(mk.id, el)
      }
      el.textContent = mk.rotulo
      el.style.background = mk.cor
    }
    this.sujo = true
  }

  private atualizarMarcadores() {
    if (!this.marcadores.length) return
    const w = this.container.clientWidth
    const h = this.container.clientHeight
    const v = new THREE.Vector3()
    const dirCam = new THREE.Vector3()
    for (const mk of this.marcadores) {
      const el = this.elMarcadores.get(mk.id)
      if (!el) continue
      v.set(...mk.ponto)
      dirCam.subVectors(v, this.camera.position)
      // esconde o marcador quando ele está atrás do carro (oclusão aproximada por raycast)
      const dist = dirCam.length()
      this.raycaster.set(this.camera.position, dirCam.normalize())
      const hit = this.raycaster.intersectObjects(this.clicaveis, false)[0]
      const oculto = hit && hit.distance < dist - 0.05
      v.project(this.camera)
      el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`
      el.style.opacity = oculto ? '0.25' : '1'
    }
  }

  private aplicarCores() {
    const tudo = new Set<MatInfo>()
    for (const l of this.porChave.values()) for (const i of l) tudo.add(i)
    for (const i of tudo) this.pintarInfo(i, null)
    if (this.segmentacao) {
      for (const [parte, l] of this.porParte) {
        const c = corDaPeca(parte)
        for (const i of l) this.pintarInfo(i, c, 0.55, 0.25)
      }
    }
    for (const [parte, cor] of Object.entries(this.estados)) {
      const c = new THREE.Color(cor)
      for (const i of this.porParte.get(parte) ?? []) this.pintarInfo(i, c, 0.55, 0.35)
    }
    const mapaDestaque = this.modoChave ? this.porChave : this.porParte
    for (const alvo of [this.selecionada, this.hover]) {
      if (!alvo) continue
      for (const i of mapaDestaque.get(alvo) ?? []) this.pintarInfo(i, AZUL, alvo === this.hover ? 0.5 : 0.65, 0.45)
    }
    this.sujo = true
  }

  private pintarInfo(i: MatInfo, c: THREE.Color | null, mistura = 0, emiss = 0) {
    const m = i.mat
    if (!m.color) return
    if (!c) {
      m.color.copy(i.cor)
      if (m.emissive) {
        m.emissive.copy(i.emissivo)
        m.emissiveIntensity = i.intensidade
      }
      return
    }
    m.color.copy(i.cor).lerp(c, mistura)
    if (m.emissive) {
      m.emissive.copy(c).multiplyScalar(emiss)
      m.emissiveIntensity = 1
    }
  }

  private pick(x: number, y: number): InfoPeca | null {
    const r = this.renderer.domElement.getBoundingClientRect()
    this.ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1)
    this.raycaster.setFromCamera(this.ndc, this.camera)
    const hit = this.raycaster.intersectObjects(this.modoChave ? this.todas : this.clicaveis, false)[0]
    if (!hit) return null
    const ud = hit.object.userData as { chave: string; parte: string | null }
    return { parte: ud.parte, chave: ud.chave, ponto: [hit.point.x, hit.point.y, hit.point.z] }
  }

  private definirHover(info: InfoPeca | null, x: number, y: number) {
    const id = info ? (this.modoChave ? info.chave : info.parte) : null
    this.renderer.domElement.style.cursor = info ? 'pointer' : 'grab'
    if (id !== this.hover) {
      this.hover = id
      this.aplicarCores()
    }
    this.onHover?.(info, x, y)
  }

  private aoPressionar = (e: PointerEvent) => {
    this.downPos = { x: e.clientX, y: e.clientY, t: performance.now() }
    this.controls.autoRotate = false
  }

  private aoSoltar = (e: PointerEvent) => {
    const d = this.downPos
    this.downPos = null
    if (!d) return
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || performance.now() - d.t > 600) return
    const info = this.pick(e.clientX, e.clientY)
    if (info) this.onClick?.(info)
  }

  private posicaoVista(nome: NomeVista) {
    const d = this.distancia
    const y = this.alvo.y
    switch (nome) {
      case 'frente': return new THREE.Vector3(0, y + d * 0.18, d)
      case 'traseira': return new THREE.Vector3(0, y + d * 0.18, -d)
      case 'esquerda': return new THREE.Vector3(d, y + d * 0.12, 0)
      case 'direita': return new THREE.Vector3(-d, y + d * 0.12, 0)
      case 'topo': return new THREE.Vector3(0.01, d * 1.1, 0.4)
      case 'tres_quartos_tras': return new THREE.Vector3(-d * 0.7, y + d * 0.3, -d * 0.72)
      default: return new THREE.Vector3(d * 0.7, y + d * 0.3, d * 0.72)
    }
  }

  vista(nome: NomeVista, suave = true) {
    const destino = this.posicaoVista(nome)
    this.controls.target.copy(this.alvo)
    if (!suave) {
      this.camera.position.copy(destino)
      this.camera.lookAt(this.alvo)
      this.sujo = true
      return
    }
    const inicio = this.camera.position.clone()
    const t0 = performance.now()
    const passo = () => {
      const k = Math.min(1, (performance.now() - t0) / 450)
      const e = 1 - Math.pow(1 - k, 3)
      this.camera.position.lerpVectors(inicio, destino, e)
      this.sujo = true
      if (k < 1) requestAnimationFrame(passo)
    }
    passo()
  }

  /** Renderiza vistas fixas do carro com as marcações e devolve imagens JPEG (data URL). */
  capturar(vistas: NomeVista[] = ['tres_quartos', 'frente', 'esquerda', 'direita', 'traseira', 'tres_quartos_tras'], largura = 800): string[] {
    const salvaPos = this.camera.position.clone()
    const salvaHover = this.hover
    const salvaSel = this.selecionada
    const salvaRatio = this.renderer.getPixelRatio()
    this.hover = null
    this.selecionada = null
    this.aplicarCores()
    const altura = Math.round(largura * 0.6)
    this.renderer.setPixelRatio(1)
    this.renderer.setSize(largura, altura, false)
    this.camera.aspect = largura / altura
    this.camera.updateProjectionMatrix()
    const tela = document.createElement('canvas')
    tela.width = largura
    tela.height = altura
    const ctx = tela.getContext('2d')!
    const out: string[] = []
    for (const v of vistas) {
      const pos = this.posicaoVista(v).sub(this.alvo).multiplyScalar(v === 'topo' ? 0.85 : 0.68).add(this.alvo)
      this.camera.position.copy(pos)
      this.camera.lookAt(this.alvo)
      this.renderer.render(this.scene, this.camera)
      ctx.fillStyle = '#f3f5f8'
      ctx.fillRect(0, 0, largura, altura)
      ctx.drawImage(this.renderer.domElement, 0, 0, largura, altura)
      out.push(tela.toDataURL('image/jpeg', 0.8))
    }
    this.renderer.setPixelRatio(salvaRatio)
    this.redimensionar()
    this.camera.position.copy(salvaPos)
    this.camera.lookAt(this.controls.target)
    this.hover = salvaHover
    this.selecionada = salvaSel
    this.aplicarCores()
    return out
  }

  /** Captura a vista atual da câmera (para anexar como foto da avaria). */
  capturarAtual(largura = 900): string {
    const salvaHover = this.hover
    this.hover = null
    this.aplicarCores()
    this.renderer.render(this.scene, this.camera)
    const src = this.renderer.domElement
    const esc = Math.min(1, largura / src.width)
    const c = document.createElement('canvas')
    c.width = Math.round(src.width * esc)
    c.height = Math.round(src.height * esc)
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#f3f5f8'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(src, 0, 0, c.width, c.height)
    this.hover = salvaHover
    this.aplicarCores()
    return c.toDataURL('image/jpeg', 0.8)
  }

  listarChaves(): string[] {
    return [...this.porChave.keys()].sort()
  }

  dispose() {
    cancelAnimationFrame(this.animando)
    this.ro.disconnect()
    this.controls.dispose()
    this.limparModelo()
    this.renderer.dispose()
    this.renderer.domElement.remove()
    this.overlay.remove()
  }
}
