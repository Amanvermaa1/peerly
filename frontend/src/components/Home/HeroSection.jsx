import { useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import { ReactTyped } from "react-typed";
import { useLottie } from "lottie-react";

import dev1 from "./dev1.json";

const options = {
  animationData: dev1,
  loop: true,
};

const HomePage = () => {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const frameIdRef = useRef(null);
  const initializedRef = useRef(false);

  // useLottie manages its own animation instance and destroys it on unmount.
  const { View } = useLottie(options);

  useEffect(() => {
    // React StrictMode safety guard — reset on cleanup so remounts re-initialize.
    if (initializedRef.current) return;
    if (!window.WebGLRenderingContext || !canvasRef.current) {
      console.warn("WebGL not supported");
      return;
    }
    initializedRef.current = true;

    const scene = new THREE.Scene();
    // Light, warm "starry" sky instead of the old dark space background.
    scene.background = new THREE.Color(0xfffdf8);

    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendererRef.current = renderer;

    const particleCount = 1800;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    // Soft light-theme stars: leaf green, butter yellow and peach.
    const starPalette = [
      new THREE.Color(0x63b17c),
      new THREE.Color(0xeec749),
      new THREE.Color(0xe99265),
    ];
    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      const radius = 12;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i3 + 2] = radius * Math.cos(phi);
      starPalette[Math.floor(Math.random() * starPalette.length)].toArray(
        colors,
        i3
      );
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      size: 0.1,
      vertexColors: true,
      blending: THREE.NormalBlending,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    const mouse = new THREE.Vector2(0, 0);
    const targetCameraPosition = new THREE.Vector3(0, 0, 5);
    const handleMouseMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handleMouseMove);

    const animate = () => {
      frameIdRef.current = requestAnimationFrame(animate);
      particles.rotation.y += 0.0008;
      particles.rotation.x += 0.0005;
      targetCameraPosition.x = mouse.x * 0.8;
      targetCameraPosition.y = mouse.y * 0.6;
      camera.position.lerp(targetCameraPosition, 0.1);
      camera.lookAt(scene.position);
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      if (frameIdRef.current) cancelAnimationFrame(frameIdRef.current);
      scene.remove(particles);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      rendererRef.current = null;
      frameIdRef.current = null;
      // Allow a fresh particle field when this component mounts again.
      initializedRef.current = false;
    };
  }, []);

  return (
    <div className="min-h-screen text-stone-900 relative overflow-hidden font-inter">
      <canvas ref={canvasRef} className="fixed top-0 left-0 w-full h-full z-0" />

      <div className="relative z-10">
        <main>
          <section className="pt-24 pb-16 md:pt-32 md:pb-24">
            <div className="max-w-7xl mx-auto px-4">
              <div className="flex flex-col lg:flex-row items-center justify-between gap-16">
                <div className="lg:w-1/2 text-center lg:text-left">
                  <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
                    <ReactTyped
                      className="text-stone-900 font-bold text-3xl sm:text-4xl md:text-6xl"
                      strings={[
                        '<span class="text-transparent bg-clip-text bg-gradient-to-r from-emerald-700 to-emerald-700">Peerly</span><br/><span class="text-stone-700">Track. Prepare. Conquer.</span><br/><span class="text-amber-700 font-extrabold">Navigate Your Future...</span>',
                      ]}
                      typeSpeed={65}
                      backSpeed={40}
                      smartBackspace
                    />
                  </h1>

                  <p className="text-xl text-stone-700 mb-10">
                    Track progress, analyze resumes, practice interviews, and grow smarter.
                  </p>

                  <div className="flex flex-wrap gap-4 justify-center lg:justify-start">
                    <Link
                      to="/profile"
                      className="px-8 py-4 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-700 shadow-lg hover:opacity-90 transition"
                    >
                      Start Tracking
                    </Link>
                    <Link
                      to="/question-tracker"
                      className="px-8 py-4 rounded-xl border border-stone-200 hover:border-amber-600 transition"
                    >
                      Explore Sheets
                    </Link>
                  </div>
                </div>

                <div className="lg:w-1/2 flex justify-center">{View}</div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default HomePage;
