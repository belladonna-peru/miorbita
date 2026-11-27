import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html, PresentationControls, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { APPS, type AppId, type Mood } from '../data/content'
import { tilt, tiltFresh } from '../lib/tilt'
import { SOON } from '../data/catalog'

export type OrbiMode = 'auto' | 'drag'
type Props = { mood: Mood; mode: OrbiMode; onPoke: () => void; onMoon: (id: AppId) => void; overlay: React.RefObject<HTMLDivElement | null> }

/** Orbi 3D: planeta con visor de cristal, ojos de luz, anillo que gira y lunas (las 4 apps). */
export default function Orbi3D(props: Props) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0.3, 7.2], fov: 38 }} gl={{ antialias: true, alpha: true }}
      style={{ touchAction: props.mode === 'drag' ? 'none' : 'pan-y' }} aria-hidden="true">
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <directionalLight position={[-5, -1, -3]} intensity={1.2} color="#38bdf8" />
      <pointLight position={[-3, -2, 3]} intensity={16} color="#f472b6" />
      <Sparkles count={60} scale={[9, 6, 4]} size={1.8} speed={0.3} color="#c7d2fe" />
      <PresentationControls enabled={props.mode === 'drag'} global={false} cursor={props.mode === 'drag'}
        snap={false} speed={1.6} zoom={1} rotation={[0, 0, 0]} polar={[-Math.PI / 2.2, Math.PI / 2.2]} azimuth={[-Infinity, Infinity]}
        damping={0.25}>
        <Orbi {...props} />
      </PresentationControls>
      <Moons onMoon={props.onMoon} overlay={props.overlay} />
    </Canvas>
  )
}

const EYE = new THREE.MeshBasicMaterial({ color: new THREE.Color('#bff6ff').multiplyScalar(1.6), toneMapped: false })
const GLOW = new THREE.MeshBasicMaterial({ color: '#67e8f9', transparent: true, opacity: 0.3, toneMapped: false, depthWrite: false })

function Orbi({ mood, mode, onPoke }: Props) {
  const root = useRef<THREE.Group>(null)
  const face = useRef<THREE.Group>(null)
  const eyes = useRef<THREE.Group>(null)
  const spinner = useRef<THREE.Group>(null)
  const sat = useRef<THREE.Group>(null)
  const bounce = useRef(0)
  const blinkAt = useRef(2)

  const lastPtr = useRef({ x: 0, y: 0, at: -10 })
  const glance = useRef({ x: 0, y: 0, next: 1.5 })
  const hopAt = useRef(6)

  useFrame((state, dt) => {
    const g = root.current
    if (!g) return
    const t = state.clock.elapsedTime
    const p = state.pointer
    if (Math.abs(p.x - lastPtr.current.x) + Math.abs(p.y - lastPtr.current.y) > 0.002) lastPtr.current = { x: p.x, y: p.y, at: t }

    // Movimiento propio: se balancea, mira a los lados y de vez en cuando da un saltito.
    if (t > glance.current.next) {
      glance.current = { x: (Math.random() * 2 - 1) * 0.9, y: (Math.random() * 2 - 1) * 0.5, next: t + 1.6 + Math.random() * 2.4 }
    }
    if (t > hopAt.current) { if (bounce.current < 0.1) bounce.current = 0.45; hopAt.current = t + 7 + Math.random() * 5 }
    const swayX = Math.sin(t * 0.45) * 0.45 + Math.sin(t * 1.1) * 0.12
    const swayY = Math.sin(t * 0.33) * 0.22

    // Entrada: inclinación del celular > puntero reciente > solo
    let tx = swayX, ty = swayY, eyeX = glance.current.x, eyeY = glance.current.y, follow = 0.25
    if (tiltFresh()) { tx = tilt.x * 1.2 + swayX * 0.25; ty = -tilt.y + swayY * 0.25; eyeX = tilt.x; eyeY = -tilt.y; follow = 0.9 }
    else if (t - lastPtr.current.at < 2.5) { tx = p.x + swayX * 0.2; ty = p.y + swayY * 0.2; eyeX = p.x; eyeY = p.y; follow = 0.15 }

    if (mode !== 'drag') {
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, tx * 0.6, 3, dt)
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -ty * 0.35, 3, dt)
      g.rotation.z = THREE.MathUtils.damp(g.rotation.z, -tx * 0.08, 3, dt)
      g.position.x = THREE.MathUtils.damp(g.position.x, tx * follow, 2.5, dt)
    }
    const tx2 = eyeX, ty2 = eyeY
    // flotación + rebote al tocar
    bounce.current = Math.max(0, bounce.current - dt * 1.5)
    const b = Math.sin(bounce.current * Math.PI * 3) * bounce.current
    g.position.y = Math.sin(t * 1.2) * 0.08 + b * 0.45
    g.scale.setScalar(1 + b * 0.07)
    // la mirada se desplaza dentro del visor
    if (eyes.current) {
      eyes.current.position.x = THREE.MathUtils.damp(eyes.current.position.x, tx2 * 0.1, 7, dt)
      eyes.current.position.y = THREE.MathUtils.damp(eyes.current.position.y, ty2 * 0.06, 7, dt)
      const closing = mood !== 'dormido' && t > blinkAt.current && t < blinkAt.current + 0.13
      eyes.current.scale.y = THREE.MathUtils.damp(eyes.current.scale.y, closing ? 0.08 : 1, 30, dt)
      if (t > blinkAt.current + 0.13) blinkAt.current = t + 2.4 + Math.random() * 3
    }
    if (face.current) face.current.rotation.z = THREE.MathUtils.damp(face.current.rotation.z, mood === 'preocupado' ? 0.05 : 0, 4, dt)
    // el anillo gira sobre su propio eje
    const speed = (mood === 'celebra' ? 2.4 : mood === 'dormido' ? 0.12 : 0.55) + Math.abs(tx) * 0.6
    if (spinner.current) spinner.current.rotation.z += dt * speed
    if (sat.current) sat.current.rotation.y -= dt * 0.9
  })

  return (
    <group ref={root}
      onClick={(e) => { e.stopPropagation(); bounce.current = 1; onPoke() }}
      onPointerOver={() => { if (mode !== 'drag') document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}>
      {/* cuerpo */}
      <mesh>
        <sphereGeometry args={[1.2, 96, 96]} />
        <meshPhysicalMaterial color="#4338ca" roughness={0.28} metalness={0.1} clearcoat={1} clearcoatRoughness={0.12}
          iridescence={0.55} iridescenceIOR={1.4} sheen={0.6} sheenColor="#a5b4fc" />
      </mesh>
      {/* atmósfera */}
      <mesh scale={1.14}>
        <sphereGeometry args={[1.2, 48, 48]} />
        <meshBasicMaterial color="#6366f1" transparent opacity={0.07} side={THREE.BackSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* visor: cápsula de cristal oscuro que sobresale del frente */}
      <group ref={face}>
        <mesh position={[0, 0.22, 0.86]} scale={[0.8, 0.44, 0.42]}>
          <sphereGeometry args={[1, 64, 48]} />
          <meshPhysicalMaterial color="#05050f" roughness={0.06} metalness={0.4} clearcoat={1} clearcoatRoughness={0.03} />
        </mesh>
        <mesh position={[-0.18, 0.36, 1.2]} rotation={[0, 0, -0.25]} scale={[0.26, 0.05, 0.02]}>
          <sphereGeometry args={[1, 24, 12]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.28} />
        </mesh>
        <group position={[0, 0.24, 1.2]}>
          <group ref={eyes} scale={1.25}>
            <Eyes mood={mood} />
          </group>
        </group>
      </group>
      {/* anillo que gira */}
      <group rotation={[Math.PI / 2 + 0.38, 0.16, 0]}>
        <group ref={spinner}>
          <Ring />
        </group>
      </group>
      {/* satélite */}
      <group ref={sat} rotation={[0.4, 0, 0.5]}>
        <mesh position={[1.55, 0, 0]}>
          <sphereGeometry args={[0.07, 24, 24]} />
          <meshBasicMaterial color={new THREE.Color('#fde68a').multiplyScalar(1.5)} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

function Ring() {
  const dashes = useRef<THREE.InstancedMesh>(null)
  const N = 56
  useLayoutEffect(() => {
    const m = new THREE.Object3D()
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2
      m.position.set(Math.cos(a) * 2.02, Math.sin(a) * 2.02, 0)
      m.rotation.set(0, 0, a)
      m.scale.set(1, i % 7 === 0 ? 2.4 : 1, 1)
      m.updateMatrix()
      dashes.current!.setMatrixAt(i, m.matrix)
    }
    dashes.current!.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <>
      <mesh>
        <torusGeometry args={[1.82, 0.035, 20, 180]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.5} metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh>
        <torusGeometry args={[1.9, 0.008, 8, 180]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.55} />
      </mesh>
      <instancedMesh ref={dashes} args={[undefined, undefined, N]}>
        <boxGeometry args={[0.012, 0.05, 0.012]} />
        <meshBasicMaterial color="#fde68a" toneMapped={false} />
      </instancedMesh>
      {[0, 2.1, 4.2].map((a, i) => (
        <mesh key={a} position={[Math.cos(a) * 1.82, Math.sin(a) * 1.82, 0]}>
          <sphereGeometry args={[i === 0 ? 0.075 : 0.05, 20, 20]} />
          <meshBasicMaterial color={new THREE.Color(i === 0 ? '#fef3c7' : '#fbbf24').multiplyScalar(1.4)} toneMapped={false} />
        </mesh>
      ))}
    </>
  )
}

/** Ojos de luz: la forma cambia con el ánimo. */
function Eyes({ mood }: { mood: Mood }) {
  const shapes = useMemo(() => {
    const capsule = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 8, 16)
    const arc = new THREE.TorusGeometry(0.1, 0.03, 10, 28, Math.PI)
    return { tall: capsule(0.06, 0.13), flat: capsule(0.03, 0.14), round: new THREE.SphereGeometry(0.1, 24, 24), arc }
  }, [])
  const L = -0.33, R = 0.33
  const eye = (x: number, side: 'L' | 'R') => {
    switch (mood) {
      case 'celebra': return <mesh geometry={shapes.arc} material={EYE} position={[x, -0.02, 0]} />
      case 'sorpresa': return <mesh geometry={shapes.round} material={EYE} position={[x, 0, 0]} />
      case 'dormido': return <mesh geometry={shapes.flat} material={EYE} position={[x, -0.06, 0]} rotation={[0, 0, Math.PI / 2]} />
      case 'guino': return side === 'R'
        ? <mesh geometry={shapes.flat} material={EYE} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} />
        : <mesh geometry={shapes.tall} material={EYE} position={[x, 0, 0]} />
      case 'preocupado': return <mesh geometry={shapes.tall} material={EYE} position={[x, -0.02, 0]} scale={[1, 0.75, 1]} rotation={[0, 0, side === 'L' ? -0.45 : 0.45]} />
      default: return <mesh geometry={shapes.tall} material={EYE} position={[x, 0, 0]} />
    }
  }
  return (
    <>
      {eye(L, 'L')}{eye(R, 'R')}
      <mesh material={GLOW} position={[L, 0, -0.02]} scale={[0.12, 0.17, 0.03]}><sphereGeometry args={[1, 16, 16]} /></mesh>
      <mesh material={GLOW} position={[R, 0, -0.02]} scale={[0.12, 0.17, 0.03]}><sphereGeometry args={[1, 16, 16]} /></mesh>
    </>
  )
}

function Moons({ onMoon, overlay }: { onMoon: (id: AppId) => void; overlay: React.RefObject<HTMLDivElement | null> }) {
  const ref = useRef<THREE.Group>(null)
  const outer = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.16
    if (outer.current) outer.current.rotation.y -= dt * 0.07
  })
  useEffect(() => () => { document.body.style.cursor = '' }, [])
  return (
    <group rotation={[0.35, 0, -0.12]}>
      <group ref={ref}>
        {APPS.map((a, i) => {
          const ang = (i / APPS.length) * Math.PI * 2
          return (
            <group key={a.id} position={[Math.cos(ang) * 2.4, 0, Math.sin(ang) * 2.4]}>
              <mesh>
                <sphereGeometry args={[0.17, 32, 32]} />
                <meshStandardMaterial color={a.color} emissive={a.color} emissiveIntensity={0.6} roughness={0.3} />
              </mesh>
              <Html center zIndexRange={[20, 0]} portal={overlay as React.RefObject<HTMLElement>}>
                <button onClick={() => onMoon(a.id)} style={{ transform: 'translateY(-26px)' }}
                  className="glass pointer-events-auto whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold text-white transition-transform duration-300 hover:scale-110">
                  {a.short}
                </button>
              </Html>
            </group>
          )
        })}
      </group>
      {/* segunda órbita: las apps que vienen */}
      <group ref={outer} rotation={[0.25, 0, 0.18]}>
        {SOON.map((a, i) => {
          const ang = (i / SOON.length) * Math.PI * 2 + 0.3
          return (
            <mesh key={a.id} position={[Math.cos(ang) * 3.1, Math.sin(ang * 2) * 0.25, Math.sin(ang) * 3.1]}>
              <sphereGeometry args={[0.08, 20, 20]} />
              <meshStandardMaterial color={a.color} emissive={a.color} emissiveIntensity={0.9} transparent opacity={0.75} />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}
