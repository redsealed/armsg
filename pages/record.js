import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import { supabase } from "../supabase";

export default function Record() {
  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [stream, setStream] = useState(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [error, setError] = useState(null);
  const router = useRouter();

  useEffect(() => {
    startCamera();
    return () => { if (stream) stream.getTracks().forEach(t => t.stop()); };
  }, []);

  async function startCamera() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: true,
      });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
      setCameraReady(true);
    } catch (err) {
      setError("Camera access denied. Please allow camera and microphone permissions, then refresh.");
    }
  }

  function startRecording() {
    chunksRef.current = [];
    const mimeType = MediaRecorder.isTypeSupported("video/mp4")
      ? "video/mp4"
      : MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
      ? "video/webm;codecs=vp8"
      : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType });
    recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
    recorder.start();
    mediaRecorderRef.current = recorder;
    setRecording(true);
    setSeconds(0);
    timerRef.current = setInterval(() => {
      setSeconds(prev => {
        if (prev >= 29) { stopRecording(); return 30; }
        return prev + 1;
      });
    }, 1000);
  }

  function stopRecording() {
    clearInterval(timerRef.current);
    if (mediaRecorderRef.current?.state !== "inactive") {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.onstop = handleUpload;
    }
    setRecording(false);
  }

  async function handleUpload() {
    setUploading(true);
    try {
      const mimeType = chunksRef.current[0]?.type || "video/webm";
      const ext = mimeType.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const id = Math.random().toString(36).substring(2, 10);
      const fileName = `${id}.${ext}`;
      const { error } = await supabase.storage
        .from("videos")
        .upload(fileName, blob, { contentType: mimeType });
      if (error) throw error;
      const { data } = supabase.storage.from("videos").getPublicUrl(fileName);
      router.push(`/share?id=${id}&url=${encodeURIComponent(data.publicUrl)}`);
    } catch (err) {
      alert("Upload failed: " + err.message);
      setUploading(false);
    }
  }

  return (
    <>
      <Head>
        <title>Record AR Message</title>
        <link href="https://fonts.googleapis.com/css2?family=Syne:wght@700&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet" />
      </Head>
      <div style={{minHeight:"100vh",background:"#0a0a0f",display:"flex",flexDirection:"column",alignItems:"center",padding:"32px 20px",color:"#fff",fontFamily:"'DM Sans',sans-serif"}}>
        
        <div style={{textAlign:"center",marginBottom:"28px"}}>
          <div style={{fontFamily:"'Syne',sans-serif",fontSize:"28px",fontWeight:700}}>
            AR<span style={{color:"#5affa0"}}>Msg</span>
          </div>
          <div style={{fontSize:"14px",color:"#666",marginTop:"4px"}}>Record your AR message</div>
        </div>

        <div style={{width:"100%",maxWidth:"400px",aspectRatio:"3/4",borderRadius:"24px",overflow:"hidden",background:"#111",position:"relative",border:"1px solid #222"}}>
          <video ref={videoRef} autoPlay muted playsInline style={{width:"100%",height:"100%",objectFit:"cover"}} />
          {recording && (
            <div style={{position:"absolute",top:14,left:14,background:"rgba(0,0,0,0.7)",borderRadius:"20px",padding:"6px 14px",display:"flex",alignItems:"center",gap:"8px",fontSize:"13px"}}>
              <div style={{width:8,height:8,borderRadius:"50%",background:"#ff4444"}} />
              <span>{30 - seconds}s left</span>
            </div>
          )}
          {!cameraReady && !error && (
            <div style={{position:"absolute",inset:0,background:"#111",display:"flex",alignItems:"center",justifyContent:"center"}}>
              <div style={{color:"#555",fontSize:"14px"}}>Starting camera...</div>
            </div>
          )}
          {error && (
            <div style={{position:"absolute",inset:0,background:"#111",display:"flex",alignItems:"center",justifyContent:"center",padding:"20px",textAlign:"center"}}>
              <div style={{color:"#ff6666",fontSize:"14px",lineHeight:1.6}}>{error}</div>
            </div>
          )}
        </div>

        {recording && (
          <div style={{width:"100%",maxWidth:"400px",height:"4px",background:"#1a1a2a",borderRadius:"2px",marginTop:"12px",overflow:"hidden"}}>
            <div style={{height:"100%",background:"#5affa0",borderRadius:"2px",width:`${(seconds/30)*100}%`,transition:"width 1s linear"}} />
          </div>
        )}

        <div style={{fontSize:"13px",color:"#555",marginTop:"14px",marginBottom:"24px",textAlign:"center"}}>
          {recording ? "Recording... tap stop when done" : "Max 30 seconds · Your face will appear in AR"}
        </div>

        {uploading ? (
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:"14px"}}>
            <div style={{width:40,height:40,border:"3px solid #1a1a2a",borderTop:"3px solid #5affa0",borderRadius:"50%",animation:"spin 0.8s linear infinite"}} />
            <div style={{color:"#666",fontSize:"14px"}}>Uploading your message...</div>
          </div>
        ) : (
          <button
            onClick={recording ? stopRecording : startRecording}
            disabled={!cameraReady || !!error}
            style={{width:"100%",maxWidth:"400px",padding:"18px",background:recording?"#ff4444":"#5affa0",color:recording?"#fff":"#0a1a0f",border:"none",borderRadius:"18px",fontFamily:"'Syne',sans-serif",fontSize:"17px",fontWeight:700,cursor:"pointer",opacity:(!cameraReady||!!error)?0.5:1}}
          >
            {recording ? "Stop Recording" : "Start Recording"}
          </button>
        )}

        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </>
  );
}