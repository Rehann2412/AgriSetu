/**
 * AgriSetu Web - Three.js 3D Mandi Yard Digital Twin
 * Visualizes the 6-stage cyber-physical yard with animated tractor-trolleys,
 * interactive orbit mouse controls, and station dispatching.
 */
export class Mandi3DTwin {
  constructor(containerId = "threeMandiContainer") {
    this.container = document.getElementById(containerId) || document.getElementById("threeMandiCanvas");
    if (!this.container) return;

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.tractor = null;
    this.barrierArm = null;
    this.stageWaypoints = [
      { x: -35, z: 0, rot: 0, label: "1. Entrance Gate & Boom Barrier" },
      { x: -18, z: 0, rot: 0, label: "2. Gross Weighbridge Scale Lane 01" },
      { x: 0, z: -8, rot: -0.4, label: "3. Sampling & Unloading Bay" },
      { x: 18, z: 0, rot: 0, label: "4. Tare Weighbridge Scale Lane 02" },
      { x: 35, z: 0, rot: 0, label: "5. Mandi Exit Gate" }
    ];
    this.currentWaypointIndex = 0;
    this.isAutoCycle = false;
    this.cycleInterval = null;

    this.init();
  }

  handleResize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const w = this.container.clientWidth || 800;
    const h = this.container.clientHeight || 520;
    if (w > 0 && h > 0) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }
  }

  init() {
    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 520;

    // 1. Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f172a); // Deep modern slate background

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    this.camera.position.set(0, 36, 55);
    this.camera.lookAt(0, 0, 0);

    // 3. Renderer
    if (this.container.tagName === "CANVAS") {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.container, antialias: true, alpha: true });
    } else {
      this.container.innerHTML = "";
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this.container.appendChild(this.renderer.domElement);
    }
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(25, 60, 35);
    dirLight.castShadow = true;
    this.scene.add(dirLight);

    const pointLight = new THREE.PointLight(0x10b981, 1.2, 50);
    pointLight.position.set(0, 15, 0);
    this.scene.add(pointLight);

    // 5. Build Mandi Physical Infrastructure
    this.buildGroundAndRoad();
    this.buildGateAndBoomBarrier();
    this.buildWeighbridges();
    this.buildUnloadingBays();
    this.buildTractorTrolley();

    // 6. Interactive Mouse Drag Orbit Controls
    this.initMouseControls();

    // 7. Handle Resize
    window.addEventListener("resize", () => {
      if (!this.container) return;
      const w = this.container.clientWidth || 800;
      const h = this.container.clientHeight || 520;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });

    // 8. Bind UI Station Controls if present
    this.bindControls();

    // 9. Start Animation Loop
    this.animate();
  }

  initMouseControls() {
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let theta = Math.PI / 4;
    let phi = Math.PI / 3.2;
    let radius = 65;

    const updateCamera = () => {
      this.camera.position.x = radius * Math.sin(phi) * Math.sin(theta);
      this.camera.position.y = radius * Math.cos(phi);
      this.camera.position.z = radius * Math.sin(phi) * Math.cos(theta);
      this.camera.lookAt(0, 2, 0);
    };
    updateCamera();

    const domTarget = (this.container.tagName === "CANVAS") ? this.container : this.renderer.domElement;

    domTarget.addEventListener("mousedown", (e) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener("mouseup", () => { isDragging = false; });

    window.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;

      theta -= deltaX * 0.007;
      phi = Math.max(0.15, Math.min(Math.PI / 2.1, phi - deltaY * 0.007));
      updateCamera();
      previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    domTarget.addEventListener("wheel", (e) => {
      e.preventDefault();
      radius = Math.max(25, Math.min(110, radius + e.deltaY * 0.05));
      updateCamera();
    }, { passive: false });
  }

  buildGroundAndRoad() {
    // Mandi Yard Concrete Ground
    const groundGeo = new THREE.PlaneGeometry(105, 65);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Main Transit Asphalt Corridor
    const roadGeo = new THREE.PlaneGeometry(95, 12);
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.05;
    road.receiveShadow = true;
    this.scene.add(road);

    // Center Road Yellow Dashed Divider
    for (let i = -40; i <= 40; i += 6) {
      const stripeGeo = new THREE.PlaneGeometry(3, 0.4);
      const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(i, 0.08, 0);
      this.scene.add(stripe);
    }
  }

  buildGateAndBoomBarrier() {
    // Gate Cabins
    const cabinGeo = new THREE.BoxGeometry(4, 5, 4);
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0x0284c7 });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(-35, 2.5, 7.5);
    this.scene.add(cabin);

    // Boom Barrier Post
    const postGeo = new THREE.CylinderGeometry(0.5, 0.5, 3.5, 16);
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b });
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(-33, 1.75, 4.5);
    this.scene.add(post);

    // Boom Barrier Arm (Pivot Group)
    this.barrierPivot = new THREE.Group();
    this.barrierPivot.position.set(-33, 3.2, 4.5);

    const armGeo = new THREE.BoxGeometry(0.3, 0.4, 9);
    const armMat = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
    const arm = new THREE.Mesh(armGeo, armMat);
    arm.position.set(0, 0, -4.5);
    this.barrierPivot.add(arm);

    this.scene.add(this.barrierPivot);
  }

  buildWeighbridges() {
    // Scale 1: Gross Weighbridge (Lane 01)
    const scaleGeo = new THREE.BoxGeometry(14, 0.4, 7);
    const scaleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5 });

    const scale1 = new THREE.Mesh(scaleGeo, scaleMat);
    scale1.position.set(-18, 0.2, 0);
    this.scene.add(scale1);

    // Scale 2: Tare Weighbridge (Lane 02)
    const scale2 = new THREE.Mesh(scaleGeo, scaleMat);
    scale2.position.set(18, 0.2, 0);
    this.scene.add(scale2);

    // Weighbridge Operator Control Cabin
    const opGeo = new THREE.BoxGeometry(5, 4, 3);
    const opMat = new THREE.MeshStandardMaterial({ color: 0x059669 });
    const opCabin = new THREE.Mesh(opGeo, opMat);
    opCabin.position.set(0, 2, 7.5);
    this.scene.add(opCabin);
  }

  buildUnloadingBays() {
    // Covered Grain Sheds (Silos & Sampling Bay)
    for (let i = -1; i <= 1; i++) {
      const shedGeo = new THREE.BoxGeometry(8, 7, 10);
      const shedMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.3 });
      const shed = new THREE.Mesh(shedGeo, shedMat);
      shed.position.set(i * 12, 3.5, -16);
      this.scene.add(shed);

      // Silo Cylinders
      const siloGeo = new THREE.CylinderGeometry(3.5, 3.5, 12, 24);
      const siloMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 });
      const silo = new THREE.Mesh(siloGeo, siloMat);
      silo.position.set(i * 12, 6, -26);
      this.scene.add(silo);
    }
  }

  buildTractorTrolley() {
    this.tractor = new THREE.Group();

    // Tractor Body
    const bodyGeo = new THREE.BoxGeometry(4, 2.5, 3);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x16a34a }); // Sonalika Green
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.set(0, 1.8, 0);
    this.tractor.add(body);

    // Tractor Cabin / Hood
    const hoodGeo = new THREE.BoxGeometry(2.5, 1.8, 2.2);
    const hoodMat = new THREE.MeshStandardMaterial({ color: 0x15803d });
    const hood = new THREE.Mesh(hoodGeo, hoodMat);
    hood.position.set(2.5, 1.4, 0);
    this.tractor.add(hood);

    // Large Rear Wheels
    const wheelGeo = new THREE.CylinderGeometry(1.4, 1.4, 0.8, 16);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });

    const w1 = new THREE.Mesh(wheelGeo, wheelMat);
    w1.rotation.x = Math.PI / 2;
    w1.position.set(-0.5, 1.4, 1.6);
    this.tractor.add(w1);

    const w2 = new THREE.Mesh(wheelGeo, wheelMat);
    w2.rotation.x = Math.PI / 2;
    w2.position.set(-0.5, 1.4, -1.6);
    this.tractor.add(w2);

    // Front Wheels
    const frontWheelGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.6, 16);
    const w3 = new THREE.Mesh(frontWheelGeo, wheelMat);
    w3.rotation.x = Math.PI / 2;
    w3.position.set(2.8, 0.8, 1.3);
    this.tractor.add(w3);

    const w4 = new THREE.Mesh(frontWheelGeo, wheelMat);
    w4.rotation.x = Math.PI / 2;
    w4.position.set(2.8, 0.8, -1.3);
    this.tractor.add(w4);

    // Attached Trolley
    const trolleyGeo = new THREE.BoxGeometry(7.5, 2.2, 3.8);
    const trolleyMat = new THREE.MeshStandardMaterial({ color: 0xd97706 }); // Golden Trolley
    const trolley = new THREE.Mesh(trolleyGeo, trolleyMat);
    trolley.position.set(-6, 2, 0);
    this.tractor.add(trolley);

    // Trolley Wheels
    const tw1 = new THREE.Mesh(wheelGeo, wheelMat);
    tw1.rotation.x = Math.PI / 2;
    tw1.position.set(-6, 1.4, 2.0);
    this.tractor.add(tw1);

    const tw2 = new THREE.Mesh(wheelGeo, wheelMat);
    tw2.rotation.x = Math.PI / 2;
    tw2.position.set(-6, 1.4, -2.0);
    this.tractor.add(tw2);

    // Grain Load (Wheat pile)
    const grainGeo = new THREE.ConeGeometry(3, 1.5, 16);
    const grainMat = new THREE.MeshStandardMaterial({ color: 0xfde047 });
    const grain = new THREE.Mesh(grainGeo, grainMat);
    grain.position.set(-6, 3.4, 0);
    this.tractor.add(grain);

    // Initial Position at Entrance
    this.tractor.position.set(-35, 0, 0);
    this.scene.add(this.tractor);
  }

  setBoomBarrier(isOpen) {
    if (this.barrierPivot) {
      this.barrierPivot.rotation.x = isOpen ? -Math.PI / 2.2 : 0;
    }
  }

  moveToStage(stageIndex) {
    if (stageIndex >= 0 && stageIndex < this.stageWaypoints.length) {
      this.currentWaypointIndex = stageIndex;
      const wp = this.stageWaypoints[stageIndex];
      this.setBoomBarrier(stageIndex === 1 || stageIndex === 4);

      const statusEl = document.getElementById("3dStageStatusDisplay");
      if (statusEl) {
        statusEl.textContent = `[ACTIVE YARD STAGE] ${wp.label}`;
      }
    }
  }

  nextStage() {
    this.currentWaypointIndex = (this.currentWaypointIndex + 1) % this.stageWaypoints.length;
    this.moveToStage(this.currentWaypointIndex);
  }

  toggleAutoCycle() {
    this.isAutoCycle = !this.isAutoCycle;
    if (this.isAutoCycle) {
      this.cycleInterval = setInterval(() => this.nextStage(), 2500);
    } else {
      if (this.cycleInterval) clearInterval(this.cycleInterval);
    }
    return this.isAutoCycle;
  }

  bindControls() {
    document.querySelectorAll("[data-3d-stage]").forEach(btn => {
      btn.addEventListener("click", () => {
        const stage = parseInt(btn.getAttribute("data-3d-stage"), 10);
        this.moveToStage(stage);
      });
    });

    const cycleBtn = document.getElementById("btn3dAutoCycle");
    if (cycleBtn) {
      cycleBtn.addEventListener("click", () => {
        const active = this.toggleAutoCycle();
        cycleBtn.textContent = active ? "[STOP AUTO TOUR]" : "[AUTO CYCLE YARD]";
        cycleBtn.classList.toggle("bg-amber-600", active);
        cycleBtn.classList.toggle("bg-emerald-700", !active);
      });
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // Smooth lerp tractor motion to current waypoint
    if (this.tractor) {
      const wp = this.stageWaypoints[this.currentWaypointIndex];
      this.tractor.position.x += (wp.x - this.tractor.position.x) * 0.05;
      this.tractor.position.z += (wp.z - this.tractor.position.z) * 0.05;
      this.tractor.rotation.y += (wp.rot - this.tractor.rotation.y) * 0.05;
    }

    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
