import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { supabase } from "../../supabase";
import Head from "next/head";

export default function View() {
  const router = useRouter();
  const [status, setStatus] = useState("loading");
  const [videoUrl, setVideoUrl] = useState(null);

  useEffect(() => {
    if (!router.isReady) return;
    const msgId = router.query.id;
    if (msgId) fetchMessage(msgId);
  }, [router.isReady]);

    async function fetchMessage(msgId) {
    try {
        const mp4Url = supabase.storage.from("videos").getPublicUrl(`${msgId}.mp4`).data.publicUrl;
        const webmUrl = supabase.storage.from("videos").getPublicUrl(`${msgId}.webm`).data.publicUrl;
        const res = await fetch(mp4Url, { method: "HEAD" });
        setVideoUrl(res.ok ? mp4Url : webmUrl);
        setStatus("ready");
    } catch (err) {
        setStatus("notfound");
  }
}

  if (status === "loading") return <Screen><p style={{color:"#666"}}>Loading your message...</p></Screen>;
  if (status === "notfound") return <Screen><p style={{color:"#666"}}>Message not found.</p></Screen>;
  if (status === "ready") {
    return (
      <Screen>
        <Head><title>You have an AR message!</title></Head>
        <div style={{fontSize:48,marginBottom:8}}>📩</div>
        <div style={{fontFamily:"'Syne',sans-serif",fontSize:26,fontWeight:700,textAlign:"center",marginBottom:8}}>You have an AR message!</div>
        <div style={{fontSize:14,color:"#666",textAlign:"center",lineHeight:1.7,maxWidth:300,marginBottom:24}}>
          Tap below to see your message. Point your phone at the floor and the person will appear in your space!
        </div>
        {[["1","Allow camera access"],["2","Point phone at floor or wall"],["3","Watch them appear!"]].map(([n,t]) => (
          <div key={n} style={{display:"flex",alignItems:"center",gap:14,background:"#14141f",border:"0.5px solid #2a2a3a",borderRadius:14,padding:"14px 16px",width:"100%",maxWidth:340,marginBottom:8}}>
            <div style={{width:28,height:28,borderRadius:"50%",background:"rgba(90,255,160,0.12)",border:"1px solid rgba(90,255,160,0.3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,color:"#5affa0",flexShrink:0}}>{n}</div>
            <div style={{fontSize:14,color:"#bbb"}}>{t}</div>
          </div>
        ))}
        <button
          style={{width:"100%",maxWidth:340,padding:18,background:"#5affa0",color:"#0a1a0f",border:"none",borderRadius:18,fontFamily:"'Syne',sans-serif",fontSize:17,fontWeight:700,cursor:"pointer",marginTop:16}}
          onClick={() => setStatus("ar")}
        >Open AR message →</button>
        <div style={{fontSize:12,color:"#444",marginTop:12}}>Works best in Chrome or Safari</div>
      </Screen>
    );
  }
  if (status === "ar") {
    return <ARView videoUrl={videoUrl} onClose={() => setStatus("ready")} />;
  }
}

function ARView({ videoUrl, onClose }) {
  const cameraStreamRef = useRef(null);
  const cameraVideoRef = useRef(null);
  const messageVideoRef = useRef(null);
  const [camReady, setCamReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    startCamera();
    return () => {
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      cameraStreamRef.current = stream;
      if (cameraVideoRef.current) {
        cameraVideoRef.current.srcObject = stream;
      }
      setCamReady(true);
    } catch (err) {
      setError("Camera denied. Video will show without AR background.");
      setCamReady(false);
    }
  }

  function handleTap() {
    if (messageVideoRef.current) {
      messageVideoRef.current.play().then(() => setPlaying(true)).catch(() => {});
    }
  }

  return (
    <div
      onClick={handleTap}
      style={{width:"100vw",height:"100vh",position:"relative",background:"#000",overflow:"hidden"}}
    >
      <Head>
        <title>AR Message</title>
        <style>{`@keyframes pulse{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.04)}} @keyframes fadein{from{opacity:0}to{opacity:1}}`}</style>
      </Head>

      {/* Live camera background */}
      <video
        ref={cameraVideoRef}
        autoPlay
        playsInline
        muted
        style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover",opacity: camReady ? 1 : 0}}
      />

      {/* Subtle dark overlay */}
      <div style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.3)"}} />

      {/* AR corner markers */}
      {[
        {top:20,left:20,borderTop:"2px solid rgba(90,255,160,0.7)",borderLeft:"2px solid rgba(90,255,160,0.7)"},
        {top:20,right:20,borderTop:"2px solid rgba(90,255,160,0.7)",borderRight:"2px solid rgba(90,255,160,0.7)"},
        {bottom:70,left:20,borderBottom:"2px solid rgba(90,255,160,0.7)",borderLeft:"2px solid rgba(90,255,160,0.7)"},
        {bottom:70,right:20,borderBottom:"2px solid rgba(90,255,160,0.7)",borderRight:"2px solid rgba(90,255,160,0.7)"},
      ].map((s,i) => (
        <div key={i} style={{position:"absolute",width:24,height:24,...s}} />
      ))}

      {/* Status pill */}
      <div style={{position:"absolute",top:16,left:"50%",transform:"translateX(-50%)",background:"rgba(0,0,0,0.7)",border:"0.5px solid rgba(90,255,160,0.3)",borderRadius:20,padding:"6px 16px",fontSize:12,color:"#5affa0",whiteSpace:"nowrap",zIndex:10}}>
        {error ? "Video mode" : camReady ? "AR active" : "Starting camera..."}
      </div>

      {/* The message video */}
      <video
        ref={messageVideoRef}
        src={videoUrl}
        playsInline
        muted
        loop
        autoPlay
        onPlay={() => setPlaying(true)}
        style={{
          position:"absolute",
          top:"50%",
          left:"50%",
          transform:"translate(-50%,-50%)",
          width:"60%",
          maxWidth:280,
          borderRadius:20,
          border:"2px solid rgba(90,255,160,0.6)",
          boxShadow:"0 0 60px rgba(90,255,160,0.15)",
          background:"#000",
          animation:"pulse 3s ease-in-out infinite",
          zIndex:5,
          display:"block",
        }}
      />

      {/* Tap to play hint */}
      {!playing && (
        <div style={{position:"absolute",top:"calc(50% + 170px)",left:"50%",transform:"translateX(-50%)",background:"rgba(0,0,0,0.6)",borderRadius:20,padding:"6px 16px",fontSize:12,color:"#aaa",whiteSpace:"nowrap",zIndex:10}}>
          Tap screen to play
        </div>
      )}

      {/* AR label */}
      {playing && (
        <div style={{position:"absolute",top:"calc(50% + 170px)",left:"50%",transform:"translateX(-50%)",background:"rgba(90,255,160,0.15)",border:"0.5px solid rgba(90,255,160,0.4)",borderRadius:20,padding:"5px 16px",fontSize:13,color:"#5affa0",whiteSpace:"nowrap",zIndex:10}}>
          AR message
        </div>
      )}

      {/* Close button */}
      <div style={{position:"absolute",bottom:0,left:0,right:0,padding:"16px 20px 36px",background:"linear-gradient(transparent,rgba(0,0,0,0.85))",zIndex:10}}>
        <button
          onClick={e => { e.stopPropagation(); onClose(); }}
          style={{width:"100%",padding:14,background:"rgba(255,255,255,0.1)",color:"#fff",border:"0.5px solid rgba(255,255,255,0.2)",borderRadius:16,fontSize:15,cursor:"pointer"}}
        >Close</button>
      </div>
    </div>
  );
}

function Screen({ children }) {
  return (
    <div style={{minHeight:"100vh",background:"#0a0a0f",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"48px 20px",color:"#fff",fontFamily:"'DM Sans',sans-serif"}}>
      <Head>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@700&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet" />
      </Head>
      {children}
    </div>
  );
}