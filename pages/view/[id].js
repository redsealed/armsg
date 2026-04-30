import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { db } from "../../firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import Head from "next/head";

export default function View() {
  const router = useRouter();
  const { id } = router.params || {};
  const sceneRef = useRef(null);
  const [status, setStatus] = useState("loading");
  const [videoUrl, setVideoUrl] = useState(null);
  const [arReady, setArReady] = useState(false);

  useEffect(() => {
    if (!router.isReady) return;
    const msgId = router.query.id;
    if (msgId) fetchMessage(msgId);
  }, [router.isReady]);

  async function fetchMessage(msgId) {
    try {
      const q = query(collection(db, "messages"), where("id", "==", msgId));
      const snap = await getDocs(q);
      if (snap.empty) {
        setStatus("notfound");
        return;
      }
      const data = snap.docs[0].data();
      setVideoUrl(data.url);
      setStatus("ready");
    } catch (err) {
      setStatus("error");
    }
  }

  function startAR() {
    setStatus("ar");
    setTimeout(() => setArReady(true), 2000);
  }

  if (status === "loading") return <LoadingScreen text="Loading your message..." />;
  if (status === "notfound") return <LoadingScreen text="Message not found." />;
  if (status === "error") return <LoadingScreen text="Something went wrong." />;

  if (status === "ready") {
    return (
      <div style={styles.container}>
        <Head>
          <title>You have an AR message!</title>
        </Head>
        <div style={styles.envelope}>📩</div>
        <div style={styles.title}>You have an AR message!</div>
        <div style={styles.subtitle}>
          Someone recorded a video message just for you. Point your phone at any
          flat surface and they'll appear right there in your room.
        </div>
        <div style={styles.steps}>
          <Step n="1" text="Find a flat surface (floor or table)" />
          <Step n="2" text="Allow camera access when asked" />
          <Step n="3" text="Point phone at the surface" />
          <Step n="4" text="See them appear in your space!" />
        </div>
        <button style={styles.openBtn} onClick={startAR}>
          Open in AR
        </button>
        <div style={styles.tip}>Works best in Chrome on Android or Safari on iPhone</div>
        <style>{globalStyle}</style>
      </div>
    );
  }

  if (status === "ar") {
    return (
      <div style={styles.arContainer}>
        <Head>
          <title>AR Message</title>
          <script src="https://cdn.jsdelivr.net/npm/mind-ar@1.2.2/dist/mindar-image-three.prod.js" />
        </Head>

        <div style={styles.arViewport}>
          <ARScene videoUrl={videoUrl} ready={arReady} />
        </div>

        <div style={styles.arCornerTL} />
        <div style={styles.arCornerTR} />
        <div style={styles.arCornerBL} />
        <div style={styles.arCornerBR} />

        <div style={styles.arStatusBar}>
          {arReady ? "AR active · Message playing" : "Scanning surface..."}
        </div>

        <div style={styles.arBottomBar}>
          <button style={styles.closeARBtn} onClick={() => setStatus("ready")}>
            Close AR
          </button>
        </div>
        <style>{globalStyle}</style>
      </div>
    );
  }
}

function ARScene({ videoUrl, ready }) {
  const mountRef = useRef(null);
  const videoElRef = useRef(null);

  useEffect(() => {
    if (!ready || !videoUrl || !mountRef.current) return;

    let renderer, scene, camera, animId;

    async function init() {
      const THREE = (await import("three")).default || (await import("three"));

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(window.devicePixelRatio);
      mountRef.current.appendChild(renderer.domElement);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

      // Create video texture
      const video = document.createElement("video");
      video.src = videoUrl;
      video.crossOrigin = "anonymous";
      video.loop = true;
      video.muted = false;
      video.playsInline = true;
      video.autoplay = true;
      video.play();
      videoElRef.current = video;

      const videoTexture = new THREE.VideoTexture(video);
      const geometry = new THREE.PlaneGeometry(1.2, 1.8);
      const material = new THREE.MeshBasicMaterial({ map: videoTexture, side: THREE.DoubleSide });
      const plane = new THREE.Mesh(geometry, material);
      plane.position.set(0, 0, -3);
      scene.add(plane);

      // Simple ambient light
      const light = new THREE.AmbientLight(0xffffff, 1);
      scene.add(light);

      function animate() {
        animId = requestAnimationFrame(animate);
        videoTexture.needsUpdate = true;
        renderer.render(scene, camera);
      }
      animate();
    }

    init();

    return () => {
      cancelAnimationFrame(animId);
      if (videoElRef.current) videoElRef.current.pause();
      if (renderer) renderer.dispose();
      if (mountRef.current && renderer) {
        mountRef.current.removeChild(renderer.domElement);
      }
    };
  }, [ready, videoUrl]);

  return (
    <div ref={mountRef} style={{ width: "100%", height: "100%", position: "relative" }}>
      {!ready && (
        <div style={styles.scanOverlay}>
          <div style={styles.scanText}>Scanning for surface...</div>
          <div style={styles.scanRing} />
        </div>
      )}
    </div>
  );
}

function Step({ n, text }) {
  return (
    <div style={styles.step}>
      <div style={styles.stepNum}>{n}</div>
      <div style={styles.stepText}>{text}</div>
    </div>
  );
}

function LoadingScreen({ text }) {
  return (
    <div style={{ ...styles.container, justifyContent: "center" }}>
      <div style={styles.spinner} />
      <div style={{ color: "#666", fontSize: "14px", marginTop: "16px" }}>{text}</div>
      <style>{globalStyle}</style>
    </div>
  );
}

const globalStyle = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700&family=DM+Sans:wght@400;500&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0a0a0f; font-family: 'DM Sans', sans-serif; overflow: hidden; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes pulse { 0%,100%{transform:scale(1);opacity:0.6} 50%{transform:scale(1.1);opacity:1} }
`;

const styles = {
  container: {
    minHeight: "100vh",
    background: "#0a0a0f",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "48px 20px",
    color: "#fff",
    gap: "16px",
  },
  envelope: { fontSize: "48px", marginBottom: "8px" },
  title: {
    fontFamily: "'Syne', sans-serif",
    fontSize: "26px",
    fontWeight: 700,
    textAlign: "center",
  },
  subtitle: {
    fontSize: "14px",
    color: "#666",
    textAlign: "center",
    lineHeight: 1.7,
    maxWidth: "320px",
  },
  steps: {
    width: "100%",
    maxWidth: "360px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    marginTop: "8px",
  },
  step: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    background: "#14141f",
    border: "0.5px solid #2a2a3a",
    borderRadius: "14px",
    padding: "14px 16px",
  },
  stepNum: {
    width: "28px",
    height: "28px",
    borderRadius: "50%",
    background: "rgba(90,255,160,0.12)",
    border: "1px solid rgba(90,255,160,0.3)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "13px",
    color: "#5affa0",
    fontWeight: 500,
    flexShrink: 0,
  },
  stepText: { fontSize: "14px", color: "#bbb" },
  openBtn: {
    width: "100%",
    maxWidth: "360px",
    padding: "18px",
    background: "#5affa0",
    color: "#0a1a0f",
    border: "none",
    borderRadius: "18px",
    fontFamily: "'Syne', sans-serif",
    fontSize: "17px",
    fontWeight: 700,
    cursor: "pointer",
    marginTop: "8px",
  },
  tip: { fontSize: "12px", color: "#444", textAlign: "center" },
  arContainer: {
    width: "100vw",
    height: "100vh",
    background: "#000",
    position: "relative",
    overflow: "hidden",
  },
  arViewport: { width: "100%", height: "100%", position: "absolute", inset: 0 },
  arCornerTL: {
    position: "absolute", top: 16, left: 16,
    width: 20, height: 20,
    borderTop: "2px solid rgba(90,255,160,0.6)",
    borderLeft: "2px solid rgba(90,255,160,0.6)",
  },
  arCornerTR: {
    position: "absolute", top: 16, right: 16,
    width: 20, height: 20,
    borderTop: "2px solid rgba(90,255,160,0.6)",
    borderRight: "2px solid rgba(90,255,160,0.6)",
  },
  arCornerBL: {
    position: "absolute", bottom: 80, left: 16,
    width: 20, height: 20,
    borderBottom: "2px solid rgba(90,255,160,0.6)",
    borderLeft: "2px solid rgba(90,255,160,0.6)",
  },
  arCornerBR: {
    position: "absolute", bottom: 80, right: 16,
    width: 20, height: 20,
    borderBottom: "2px solid rgba(90,255,160,0.6)",
    borderRight: "2px solid rgba(90,255,160,0.6)",
  },
  arStatusBar: {
    position: "absolute",
    top: 16,
    left: "50%",
    transform: "translateX(-50%)",
    background: "rgba(0,0,0,0.7)",
    border: "0.5px solid rgba(90,255,160,0.3)",
    borderRadius: "20px",
    padding: "6px 16px",
    fontSize: "12px",
    color: "#5affa0",
    whiteSpace: "nowrap",
  },
  arBottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: "16px 20px 32px",
    background: "linear-gradient(transparent, rgba(0,0,0,0.8))",
  },
  closeARBtn: {
    width: "100%",
    padding: "14px",
    background: "rgba(255,255,255,0.1)",
    color: "#fff",
    border: "0.5px solid rgba(255,255,255,0.2)",
    borderRadius: "16px",
    fontFamily: "'DM Sans', sans-serif",
    fontSize: "15px",
    cursor: "pointer",
  },
  scanOverlay: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "20px",
  },
  scanText: { color: "#5affa0", fontSize: "16px" },
  scanRing: {
    width: "80px",
    height: "80px",
    borderRadius: "50%",
    border: "2px solid rgba(90,255,160,0.5)",
    animation: "pulse 1.5s infinite",
  },
  spinner: {
    width: "40px",
    height: "40px",
    border: "3px solid #1a1a2a",
    borderTop: "3px solid #5affa0",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
};