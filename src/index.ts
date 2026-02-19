import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as dat from 'dat.gui';
import { Octree } from './Octree';


import './style.css';




const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera( 75, window.innerWidth / window.innerHeight, 0.1, 1000 );

const renderer = new THREE.WebGLRenderer();
renderer.setSize( window.innerWidth, window.innerHeight );
document.body.appendChild( renderer.domElement );

const geometry = new THREE.BoxGeometry( 0.5, 0.5, 0.5 );
const material = new THREE.MeshBasicMaterial( { color: 0x00ff00 } );

const controls = new OrbitControls( camera, renderer.domElement );
controls.update();

camera.position.z = 15;






// create octree
const size = new THREE.Vector3( 20, 20, 20 );
const box = new THREE.Box3( size.clone().negate(), size.clone() );
const octree = new Octree<THREE.Mesh>( box );
const iter = 100;

// create a bunch of cubes and add them to the scene and octree
for ( let i = 0; i < 20; i++ ) {
  const cube = new THREE.Mesh( geometry, material );
  cube.position.set(
    ( Math.random() - 0.5 ) * ( size.x - 0.5 ) * 2,
    ( Math.random() - 0.5 ) * ( size.y - 0.5 ) * 2,
    ( Math.random() - 0.5 ) * ( size.z - 0.5 ) * 2
  );
  scene.add( cube );
  octree.add( cube );
}

// add a bunch to a particular octant to test the splitting of the octree
for ( let i = 0; i < iter; i++ ) {
  const cube = new THREE.Mesh( geometry, material );
  cube.position.set(
    ( Math.random() ) * ( size.x - 0.5 ),
    ( Math.random() ) * ( size.y - 0.5 ),
    ( Math.random() ) * ( size.z - 0.5 )
  );
  scene.add( cube );
  octree.add( cube );
}



octree.addDebugHelpers( scene );

window.onresize = () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize( window.innerWidth, window.innerHeight );
};

console.log( octree );

function animate () {
  requestAnimationFrame( animate );

  controls.update();

  renderer.render( scene, camera );
}

animate();