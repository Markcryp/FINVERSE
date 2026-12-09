
import { useMemo, useRef, useState } from 'react'

import { Canvas, useFrame } from '@react-three/fiber'

import {
  Float,
  MeshDistortMaterial,
  OrbitControls,
  Sparkles as DreiSparkles,
  Stars,
} from '@react-three/drei'

import { motion } from 'framer-motion'

import {
  ArrowRight,
  ArrowUpRight,
  Activity,
  BarChart3,
  Wallet,
  Target,
  ShieldCheck,
  Menu,
  X,
  CircleDollarSign,
  TrendingUp,
  ChevronDown,
  Sparkles,
} from 'lucide-react'

import './home.css'

function FinancialPlanet() {
  const planetRef = useRef(null)
  const ringRef = useRef(null)
  const innerRingRef = useRef(null)

  useFrame((_, delta) => {
    if (planetRef.current) {
      planetRef.current.rotation.y += delta * 0.12
      planetRef.current.rotation.x += delta * 0.025
    }

    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.09
    }

    if (innerRingRef.current) {
      innerRingRef.current.rotation.x += delta * 0.08
    }
  })

  return (
    <group>
      <Float
        speed={1.2}
        rotationIntensity={0.12}
        floatIntensity={0.35}
      >
        <mesh ref={planetRef}>
          <icosahedronGeometry args={[1.55, 5]} />

          <MeshDistortMaterial
            color="#102e58"
            emissive="#0877c9"
            emissiveIntensity={0.45}
            roughness={0.24}
            metalness={0.8}
            distort={0.18}
            speed={1.5}
          />
        </mesh>

        <mesh scale={1.035}>
          <icosahedronGeometry args={[1.55, 4]} />

          <meshBasicMaterial
            color="#38cfff"
            wireframe
            transparent
            opacity={0.13}
          />
        </mesh>

        <mesh
          ref={ringRef}
          rotation={[1.05, 0.2, 0.2]}
        >
          <torusGeometry args={[2.05, 0.012, 16, 180]} />

          <meshBasicMaterial
            color="#42d9ff"
            transparent
            opacity={0.8}
          />
        </mesh>

        <mesh rotation={[1.05, 0.2, 0.2]}>
          <torusGeometry args={[2.2, 0.004, 12, 180]} />

          <meshBasicMaterial
            color="#8c65ff"
            transparent
            opacity={0.65}
          />
        </mesh>

        <mesh
          ref={innerRingRef}
          rotation={[0.8, 1.1, 0.4]}
        >
          <torusGeometry args={[1.85, 0.008, 12, 160]} />

          <meshBasicMaterial
            color="#8cddff"
            transparent
            opacity={0.55}
          />
        </mesh>

        <mesh position={[0.8, 0.75, 1.05]}>
          <sphereGeometry args={[0.075, 24, 24]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>

        <mesh position={[-1.1, -0.4, 0.9]}>
          <sphereGeometry args={[0.055, 20, 20]} />
          <meshBasicMaterial color="#9a7aff" />
        </mesh>
      </Float>

      <DreiSparkles
        count={90}
        scale={6}
        size={2.2}
        speed={0.35}
        color="#55dfff"
      />
    </group>
  )
}

function PlanetScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 7], fov: 42 }}
      dpr={[1, 1.6]}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.8} />

      <pointLight
        position={[4, 3, 5]}
        intensity={35}
        color="#27c9ff"
      />

      <pointLight
        position={[-4, -2, 2]}
        intensity={20}
        color="#7954ff"
      />

      <Stars
        radius={70}
        depth={45}
        count={1800}
        factor={3}
        saturation={0.5}
        fade
        speed={0.5}
      />

      <FinancialPlanet />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.35}
        minPolarAngle={Math.PI / 2.5}
        maxPolarAngle={Math.PI / 1.7}
      />
    </Canvas>
  )
}

const features = [
  {
    icon: ArrowUpRight,
    title: 'Track transactions',
    description:
      'Keep income and expenses organized in one clear financial workspace.',
    number: '01',
  },
  {
    icon: Wallet,
    title: 'Manage budgets',
    description:
      'Create budgets, monitor spending and understand where your money goes.',
    number: '02',
  },
  {
    icon: Target,
    title: 'Reach savings goals',
    description:
      'Set meaningful targets and follow your progress as you build better habits.',
    number: '03',
  },
  {
    icon: BarChart3,
    title: 'Understand your finances',
    description:
      'Explore financial summaries and visual insights to make informed decisions.',
    number: '04',
  },
]

const steps = [
  {
    number: '01',
    title: 'Create your account',
    description:
      'Start with your own FINVERSE account and set up your financial workspace.',
  },
  {
    number: '02',
    title: 'Organize your money',
    description:
      'Record transactions, create budgets and define the savings goals that matter.',
  },
  {
    number: '03',
    title: 'Follow your progress',
    description:
      'Use your dashboard and financial summaries to understand your progress.',
  },
]

const faqs = [
  {
    question: 'What is FINVERSE?',
    answer:
      'FINVERSE is a personal finance platform designed to help you organize transactions, manage budgets, track savings goals and understand your finances.',
  },
  {
    question: 'Is FINVERSE suitable for beginners?',
    answer:
      'Yes. FINVERSE is designed around a clear workspace that helps you organize your financial activity step by step.',
  },
  {
    question: 'Can I track my savings goals?',
    answer:
      'Yes. You can create savings goals and monitor your progress from your finance workspace.',
  },
  {
    question: 'Can I access FINVERSE on my phone?',
    answer:
      'The landing page is designed to adapt to different screen sizes. Your finance workspace can also be accessed through a supported mobile browser.',
  },
]

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="home-section-heading">
      <span className="home-eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  )
}

export default function Home({ onGetStarted, onSignIn }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState(0)

  const navigation = useMemo(
    () => [
      { label: 'Home', href: '#home' },
      { label: 'About', href: '#about' },
      { label: 'Features', href: '#features' },
      { label: 'How it works', href: '#how-it-works' },
      { label: 'FAQ', href: '#faq' },
    ],
    [],
  )

  function closeMenu() {
    setMenuOpen(false)
  }

  function scrollToSection(event, href) {
    event.preventDefault()

    document.querySelector(href)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })

    closeMenu()
  }

  return (
    <main className="home-page" id="home">
      <div className="home-background-glow home-glow-one" />
      <div className="home-background-glow home-glow-two" />

      <header className="home-navbar">
        <a
          href="#home"
          className="home-brand"
          onClick={(event) => scrollToSection(event, '#home')}
        >
          <span className="home-brand-icon">F</span>
          <span>
            FINVERSE<span className="home-brand-dot">.</span>
          </span>
        </a>

        <nav className={`home-nav-links ${menuOpen ? 'home-nav-open' : ''}`}>
          {navigation.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={(event) => scrollToSection(event, item.href)}
            >
              {item.label}
            </a>
          ))}

          <div className="home-mobile-actions">
            <button onClick={onSignIn}>Sign In</button>

            <button
              className="home-mobile-cta"
              onClick={onGetStarted}
            >
              Get Started <ArrowRight size={16} />
            </button>
          </div>
        </nav>

        <div className="home-navbar-actions">
          <button
            className="home-signin-button"
            onClick={onSignIn}
          >
            Sign In
          </button>

          <button
            className="home-primary-button"
            onClick={onGetStarted}
          >
            Get Started <ArrowRight size={17} />
          </button>
        </div>

        <button
          className="home-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </header>

      <section className="home-hero">
        <div className="home-hero-copy">
          <motion.div
            className="home-hero-label"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <Sparkles size={15} />
            YOUR FINANCIAL UNIVERSE
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
          >
            Your money.
            <br />
            Your <span>universe.</span>
          </motion.h1>

          <motion.p
            className="home-hero-description"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            Take control of your financial journey. Track your spending,
            build smarter budgets and turn your savings goals into progress.
          </motion.p>

          <motion.div
            className="home-hero-actions"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <button
              className="home-primary-button home-hero-cta"
              onClick={onGetStarted}
            >
              Start your journey <ArrowRight size={18} />
            </button>

            <a
              href="#about"
              className="home-explore-link"
              onClick={(event) => scrollToSection(event, '#about')}
            >
              Explore FINVERSE <ArrowUpRight size={17} />
            </a>
          </motion.div>

          <motion.div
            className="home-hero-proof"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            <div className="home-proof-icon">
              <Activity size={17} />
            </div>

            <span>A clearer view of your financial life.</span>
          </motion.div>
        </div>

        <motion.div
          className="home-hero-visual"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2 }}
        >
          <div className="home-planet-glow" />

          <PlanetScene />

          <div className="home-floating-card home-floating-balance">
            <div className="home-floating-card-icon">
              <CircleDollarSign size={18} />
            </div>

            <div>
              <small>YOUR FINANCES</small>
              <strong>All in one place</strong>
            </div>
          </div>

          <div className="home-floating-card home-floating-growth">
            <div className="home-floating-card-icon purple">
              <TrendingUp size={18} />
            </div>

            <div>
              <small>YOUR PROGRESS</small>
              <strong>Built step by step</strong>
            </div>
          </div>
        </motion.div>

        <div className="home-hero-bottom">
          <span>SCROLL TO EXPLORE</span>
          <div className="home-scroll-line" />
        </div>
      </section>

      <section className="home-about home-section" id="about">
        <div className="home-about-visual">
          <div className="home-about-orbit orbit-one" />
          <div className="home-about-orbit orbit-two" />

          <div className="home-about-core">
            <span>F</span>
          </div>

          <div className="home-about-tag tag-one">
            <Wallet size={16} /> Money management
          </div>

          <div className="home-about-tag tag-two">
            <Target size={16} /> Financial goals
          </div>

          <div className="home-about-tag tag-three">
            <BarChart3 size={16} /> Clear insights
          </div>
        </div>

        <div className="home-about-copy">
          <span className="home-eyebrow">ABOUT FINVERSE</span>

          <h2>
            More than tracking money.
            <br />
            <span>A better way to manage it.</span>
          </h2>

          <p>
            FINVERSE brings your everyday financial activities into one
            organized space. Instead of jumping between scattered records,
            you can see your transactions, budgets and savings goals together.
          </p>

          <p>
            Our mission is simple: make personal finance easier to understand
            and help you build better habits through visibility, organization
            and consistent progress.
          </p>

          <button
            className="home-text-link"
            onClick={onGetStarted}
          >
            Discover your FINVERSE <ArrowRight size={18} />
          </button>
        </div>
      </section>

      <section className="home-features home-section" id="features">
        <SectionHeading
          eyebrow="YOUR FINANCES, CONNECTED"
          title="Everything in its orbit."
          description="The essential tools to organize your money and understand your financial progress."
        />

        <div className="home-feature-grid">
          {features.map((feature, index) => {
            const Icon = feature.icon

            return (
              <motion.article
                className="home-feature-card"
                key={feature.number}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.55, delay: index * 0.1 }}
              >
                <div className="home-feature-top">
                  <span>{feature.number}</span>

                  <div className="home-feature-icon">
                    <Icon size={23} />
                  </div>
                </div>

                <h3>{feature.title}</h3>
                <p>{feature.description}</p>

                <div className="home-feature-line" />
              </motion.article>
            )
          })}
        </div>
      </section>

      <section
        className="home-process home-section"
        id="how-it-works"
      >
        <SectionHeading
          eyebrow="A SIMPLE JOURNEY"
          title="Three steps. More clarity."
          description="Start organizing your finances with a simple, practical workflow."
        />

        <div className="home-steps">
          {steps.map((step, index) => (
            <motion.article
              className="home-step"
              key={step.number}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.15 }}
            >
              <div className="home-step-number">{step.number}</div>

              <div className="home-step-content">
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>

              {index !== steps.length - 1 && (
                <div className="home-step-arrow">
                  <ArrowRight size={20} />
                </div>
              )}
            </motion.article>
          ))}
        </div>
      </section>

      <section className="home-security home-section">
        <div className="home-security-icon">
          <ShieldCheck size={30} />
        </div>

        <div>
          <span className="home-eyebrow">YOUR FINANCIAL WORKSPACE</span>

          <h2>Your money deserves organization.</h2>

          <p>
            Access your personal workspace through your FINVERSE account.
            Keep your financial records organized and available when you need them.
          </p>
        </div>

        <button
          className="home-outline-button"
          onClick={onGetStarted}
        >
          Create your account <ArrowRight size={17} />
        </button>
      </section>

      <section className="home-faq home-section" id="faq">
        <SectionHeading
          eyebrow="QUESTIONS & ANSWERS"
          title="Curious about FINVERSE?"
          description="A few things you might want to know before getting started."
        />

        <div className="home-faq-list">
          {faqs.map((faq, index) => (
            <div
              className={`home-faq-item ${
                openFaq === index ? 'faq-open' : ''
              }`}
              key={faq.question}
            >
              <button
                className="home-faq-question"
                onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                aria-expanded={openFaq === index}
              >
                <span>{faq.question}</span>
                <ChevronDown size={20} />
              </button>

              {openFaq === index && (
                <motion.p
                  className="home-faq-answer"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                >
                  {faq.answer}
                </motion.p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="home-final-cta">
        <div className="home-final-glow" />

        <span className="home-eyebrow">
          YOUR NEXT CHAPTER STARTS HERE
        </span>

        <h2>
          Ready to take control
          <br />
          of your <span>financial universe?</span>
        </h2>

        <p>Start building better financial habits with FINVERSE.</p>

        <button
          className="home-primary-button home-final-button"
          onClick={onGetStarted}
        >
          Get started for free <ArrowRight size={18} />
        </button>
      </section>

      <footer className="home-footer">
        <a
          href="#home"
          className="home-brand"
          onClick={(event) => scrollToSection(event, '#home')}
        >
          <span className="home-brand-icon">F</span>

          <span>
            FINVERSE<span className="home-brand-dot">.</span>
          </span>
        </a>

        <p>YOUR MONEY, YOUR UNIVERSE.</p>

        <div className="home-footer-links">
          <a
            href="#about"
            onClick={(event) => scrollToSection(event, '#about')}
          >
            About
          </a>

          <a
            href="#features"
            onClick={(event) => scrollToSection(event, '#features')}
          >
            Features
          </a>

          <button onClick={onSignIn}>Sign In</button>
        </div>

        <span className="home-copyright">
          © {new Date().getFullYear()} FINVERSE. All rights reserved.
        </span>
      </footer>
    </main>
  )
}
