// import { Route, Routes } from "react-router-dom";
// import Sidebar from "./components/Sidebar";
// import HomePage from "./pages/HomePage";
// import FavoritesPage from "./pages/FavoritesPage";

// function App() {
//   return (
//     <div className="flex">
//       <Sidebar />
//       <Routes>
//         <Route path="/" element={<HomePage />} />
//         <Route path="/favorites" element={<FavoritesPage />} />
//       </Routes>
//     </div>
//   );
// }

// export default App;
import * as ecs from "@8thwall/ecs";
// import * as THREE from "three";
import React from "react";
const { THREE } = window;

function App() {
  return (
    <div className="flex">
      <cloneComponents sourceEid={1} targetEid={2} world={world} />
    </div>
  );
}

export default App;

// Components used by the Tap Place spawner
const {
  BoxGeometry,
  Material,
  Position,
  Quaternion,
  Scale,
  Shadow,
  ScaleAnimation,
} = ecs;
const { vec3, quat } = ecs.math;

const rgb = (color) => ({
  r: (color >> 16) % 256, // eslint-disable-line no-bitwise
  g: (color >> 8) % 256, // eslint-disable-line no-bitwise
  b: color % 256,
});

const componentsForClone = [
  Position,
  Quaternion,
  Scale,
  Shadow,
  BoxGeometry,
  Material,
  ScaleAnimation,
  ecs.PositionAnimation,
  ecs.RotateAnimation,
  ecs.CustomPropertyAnimation,
  ecs.CustomVec3Animation,
  ecs.FollowAnimation,
  ecs.LookAtAnimation,
  ecs.GltfModel,
  ecs.Collider,
  ecs.ParticleEmitter,
  ecs.Ui,
  ecs.Audio,
];

const cloneComponents = (sourceEid, targetEid, world) => {
  componentsForClone.forEach((component) => {
    if (component.has(world, sourceEid)) {
      const properties = component.get(world, sourceEid);
      component.set(world, targetEid, { ...properties });
    }
  });
};

const q = quat.zero();
const v = vec3.zero();
const touchPoint = vec3.zero();

ecs.registerComponent({
  name: "Tap Place",
  schema: {
    entityToSpawn: ecs.eid, // Entity ID for the entity to spawn
    groundEntity: ecs.eid, // Entity ID for the ground object
    minScale: ecs.f32, // Minimum scale for the spawned entity
    maxScale: ecs.f32, // Maximum scale for the spawned entity
  },
  schemaDefaults: {
    minScale: 1.0, // Default minimum scale is 1.0
    maxScale: 3.0, // Default maximum scale is 3.0
  },
  add: (world, component) => {
    const { groundEntity, entityToSpawn, minScale, maxScale } =
      component.schema;
    const { eid, schemaAttribute } = component;
    if (!groundEntity) {
      console.error("Ground entity not set in schema");
      return;
    }

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let lastInteractionTime = 0;

    function handleInteraction(event) {
      const newGroundEntity = schemaAttribute.get(eid).groundEntity;
      const currentTime = Date.now();
      if (currentTime - lastInteractionTime < 500) {
        return;
      }
      lastInteractionTime = currentTime;

      if (event.touches) {
        mouse.x = (event.touches[0].clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.touches[0].clientY / window.innerHeight) * 2 + 1;
      } else {
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
      }

      raycaster.setFromCamera(mouse, world.three.activeCamera);

      const groundObject = world.three.entityToObject.get(newGroundEntity);

      if (!groundObject) {
        console.error(
          "Ground object not found for entity ID:",
          newGroundEntity
        );
        return;
      }

      const intersects = raycaster.intersectObject(groundObject, true);

      if (intersects.length > 0) {
        touchPoint.setFrom(intersects[0].point);

        const prompt = document.getElementById("promptText");
        if (prompt) {
          prompt.style.display = "none";
        }

        const newEid = world.createEntity();

        const randomScale = Math.random() * (maxScale - minScale) + minScale;

        if (entityToSpawn) {
          // Clone an entity at the target position, with an initial scale of zero.
          cloneComponents(entityToSpawn, newEid, world);
          Position.set(world, newEid, touchPoint);
          Scale.set(world, newEid, v.makeZero());
        } else {
          // If no clone entity is indicated, spawn a box instead.
          Position.set(
            world,
            newEid,
            v.setXyz(touchPoint.x, randomScale / 2, touchPoint.z)
          );
          Quaternion.set(world, newEid, q.makeYDegrees(Math.random() * 360));
          Scale.set(world, newEid, v.makeZero());
          Shadow.set(world, newEid, { castShadow: true, receiveShadow: false });
          BoxGeometry.set(world, newEid, { width: 1, height: 1, depth: 1 });
          Material.set(world, newEid, rgb(0xae00ff));
        }

        ScaleAnimation.set(world, newEid, {
          fromX: 0,
          fromY: 0,
          fromZ: 0,
          toX: randomScale,
          toY: randomScale,
          toZ: randomScale,
          duration: 500,
          loop: false,
          easeIn: true,
          easeOut: true,
        });
      }
    }

    window.addEventListener("click", handleInteraction);
    window.addEventListener("touchstart", handleInteraction);
  },
});
