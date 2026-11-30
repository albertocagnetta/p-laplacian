(async()=>{
  const status=document.querySelector('#status'),start=document.querySelector('#start'),frame=document.querySelector('#stage');
  const hud = document.querySelector('#camera-hud');
  const levelPanel = document.querySelector('#level-panel');
  const fluxPause = document.querySelector('#pause');
  const message=text=>{status.textContent=text};
  try {
    if(!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)throw Error('Open this page over HTTPS or on localhost to use a camera.');
    const response=await fetch('model/torri.json');
    if(!response.ok)throw Error('The tower data could not be loaded.');
    const data=await response.json();
    let ui,tracking=false,acquired=0,first=true,started=false;
    AFRAME.registerComponent('phase-towers',{
      init(){
        const model=PhaseTowers.make(data);
        this.el.setObject3D('mesh',PhaseTowers.mountOnVerticalPoster(model.group));
        ui=PhaseUI(model,2);
      },
      tick(t,dt){
        if(!tracking||!ui||performance.now()-acquired<350)return;
        if(first){ui.reset();first=false;levelPanel.hidden=false}ui.advance(dt/1000);
      }
    });
    const scene=document.createElement('a-scene');
    scene.setAttribute('embedded','');
    scene.setAttribute('vr-mode-ui','enabled: false');
    scene.setAttribute('xr-mode-ui','enabled: false');
    scene.setAttribute('device-orientation-permission-ui','enabled: false');
    scene.setAttribute('renderer','colorManagement: true; antialias: true; alpha: true');
    scene.setAttribute('mindar-image','imageTargetSrc: assets/targets.mind?v=ocean-concave-v2; autoStart: false; maxTrack: 1; warmupTolerance: 5; missTolerance: 5; filterMinCF: 0.0007; filterBeta: 300; uiScanning: no; uiLoading: no; uiError: no');
    scene.innerHTML='<a-camera position="0 0 0" look-controls="enabled:false" wasd-controls="enabled:false"></a-camera><a-entity id="flux" mindar-image-target="targetIndex: 0"><a-entity stable-target-pose><a-entity flux-model scale=".133333 .136364 .15" position=".02 -.062455 .1725"></a-entity></a-entity></a-entity><a-entity id="towers" mindar-image-target="targetIndex: 1"><a-entity stable-target-pose><a-entity phase-towers></a-entity></a-entity></a-entity><a-entity light="type: ambient; intensity: 1.3"></a-entity><a-entity light="type: directional; intensity: 1" position="1 4 3"></a-entity>';
    let current='';
    for(const id of ['flux','towers']){
      const anchor=scene.querySelector('#'+id);
      anchor.addEventListener('targetFound',()=>{
        current=id;tracking=id==='towers';acquired=performance.now();
        levelPanel.hidden=!tracking||first;fluxPause.hidden=tracking;
        message(tracking?'Phase plane found. Look from slightly above and to one side.':'Flow target found.');
      });
      anchor.addEventListener('targetLost',()=>{
        if(current!==id)return;
        current='';tracking=false;levelPanel.hidden=true;fluxPause.hidden=true;
        message('Point at the whole printed figure.');
      });
    }
    scene.addEventListener('loaded',()=>{start.disabled=false;message('Place the target on a second screen or print it.')},{once:true});
    const cameraSystem = () => scene.systems['mindar-image-system'];
    function fitCameraFrame() {
      const system = cameraSystem();
      const { videoWidth, videoHeight } = system.video;
      if (!videoWidth || !videoHeight) return;
      frame.style.setProperty('--camera-aspect', videoWidth / videoHeight);
      scene.resize();
      // MindAR sizes the video and updates the projection from this same frame.
      system._resize();
    }
    const frameObserver = new ResizeObserver(fitCameraFrame);

    function failure() {
      frameObserver.disconnect();
      cameraSystem().video?.removeEventListener('resize', fitCameraFrame);
      document.body.classList.remove('camera-on');
      frame.prepend(status);
      hud.hidden = true;
      message('Camera unavailable. Check browser permissions, then reload to retry.');
      start.hidden = true;
      document.querySelector('#retry').hidden = false;
    }
    scene.addEventListener('arError',failure);
    scene.addEventListener('arReady',()=>{
      start.hidden=true;
      message('Point at the whole printed figure.');
      hud.prepend(status);
      hud.hidden = false;
      document.body.classList.add('camera-on');
      fitCameraFrame();
      cameraSystem().video.addEventListener('resize', fitCameraFrame);
      frameObserver.observe(frame);
    }, { once: true });
    start.onclick=async()=>{start.disabled=true;started=true;message('Starting camera…');try{await cameraSystem().start()}catch(e){failure()}};
    document.querySelector('#retry').onclick=()=>location.reload();
    window.addEventListener('pagehide',()=>{
      if(started)cameraSystem().video?.srcObject?.getTracks().forEach(t=>t.stop());
    });
    window.addEventListener('pageshow',e=>{if(e.persisted&&started)location.reload()});
    frame.append(scene);
  }catch(e){start.disabled=true;message(e.message)}
})();
