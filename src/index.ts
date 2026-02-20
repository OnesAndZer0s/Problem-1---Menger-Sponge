import * as THREE from 'three';
import * as dat from 'dat.gui';
import { Octree } from './Octree';


import './style.css';
import { CustomControls } from './CustomControls';




const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera( 75, window.innerWidth / window.innerHeight, 0.1, 1000 );

// set background to gray
scene.background = new THREE.Color( 0x808080 );

// light shadow
const directionalLight = new THREE.DirectionalLight( 0xffffff, 1 );
directionalLight.position.set( 5, 10, 7.5 );
directionalLight.castShadow = true;
scene.add( directionalLight );



const renderer = new THREE.WebGLRenderer();
renderer.setSize( window.innerWidth, window.innerHeight );
document.body.appendChild( renderer.domElement );

const material = new THREE.MeshStandardMaterial( { color: 0x0088ff } );

const controls = new CustomControls( camera, renderer.domElement );
controls.lookSpeed = 0.1;

camera.position.z = 15;




const s = 20;

// generate geometry for a cube of size s
let geoArr: THREE.BoxGeometry[] = [];
for ( var i = 1; i < 8; i++ ) {
  geoArr.push( new THREE.BoxGeometry( s / ( 3 ** i ), s / ( 3 ** i ), s / ( 3 ** i ) ) );

}

console.log( geoArr );
// create octree
const size = new THREE.Vector3( s / 2, s / 2, s / 2 );
const box = new THREE.Box3( size.clone().negate(), size.clone() );
const octree = new Octree<THREE.Mesh>( box );



function generateMengerSponge ( level: number, size: number, center: THREE.Vector3 ): THREE.Mesh[] {
  if ( level === 0 ) {
    const geometry = new THREE.BoxGeometry( size, size, size );
    const cube = new THREE.Mesh( geometry, material );
    cube.position.copy( center );
    return [ cube ];
  }
  else {
    const cubes: THREE.Mesh[] = [];
    const newSize = size / 3;
    for ( var x = -1; x <= 1; x++ ) {
      for ( var y = -1; y <= 1; y++ ) {
        for ( var z = -1; z <= 1; z++ ) {
          if ( Math.abs( x ) + Math.abs( y ) + Math.abs( z ) > 1 ) {
            const newCenter = center.clone().add( new THREE.Vector3( x * newSize, y * newSize, z
              * newSize ) );
            cubes.push( ...generateMengerSponge( level - 1, newSize, newCenter ) );
          }
        }
      }
    }
    return cubes;
  }
}


// generate level 1 menger sponge
var level1 = generateMengerSponge( 1, s, new THREE.Vector3( 0, 0, 0 ) );

// add level 1 cubes to octree
for ( const cube of level1 ) {
  octree.add( cube );
  scene.add( cube );
}

octree.addDebugHelpers( scene );

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// state
let width = 0
let height = 0
let intersects: THREE.Intersection[] = []
let hovered: any = {}

// events
window.addEventListener( 'pointermove', ( e ) => {
  mouse.set( ( e.clientX / width ) * 2 - 1, -( e.clientY / height ) * 2 + 1 )
  raycaster.setFromCamera( mouse, camera )
  intersects = raycaster.intersectObjects( scene.children, true ).filter( ( hit ) => hit.object.type !== "Box3Helper" )

  // If a previously hovered item is not among the hits we must call onPointerOut
  // Object.keys( hovered ).forEach( ( key ) => {
  //   const hit = intersects.find( ( hit ) => hit.object.uuid === key )
  //   if ( hit === undefined ) {
  //     const hoveredItem = hovered[ key ];
  //     // if ( hoveredItem.object.onPointerOver ) hoveredItem.object.onPointerOut( hoveredItem )
  //     delete hovered[ key ]
  //   }
  // } )

  intersects.forEach( ( hit ) => {
    // // If a hit has not been flagged as hovered we must call onPointerOver
    if ( !hovered[ hit.object.uuid ] ) {
      // filter out Box3Helpers
      hovered[ hit.object.uuid ] = hit
      //   // if ( hit.object.onPointerOver ) hit.object.onPointerOver( hit )
    }
    // // Call onPointerMove
    // if ( hit.object.onPointerMove ) hit.object.onPointerMove( hit )
  } )
} )



window.addEventListener( 'click', ( e ) => {
  controls.lock()

  // controls.lock();

  if ( intersects.length === 0 ) return
  var item = intersects[ 0 ].object as THREE.Mesh;
  var p = item.position.clone();
  // intersects.forEach( ( hit ) => {
  // var item = hit.object as THREE.Mesh
  // remove from intersects so we don't have to worry about it anymore


  var s = generateMengerSponge( 1, ( item.geometry as THREE.BoxGeometry ).parameters.width, p );

  s.forEach( ( cube ) => {
    octree.add( cube );
    scene.add( cube );
  } );

  intersects = intersects.filter( ( hit ) => hit.object.uuid !== item.uuid )
  octree.remove( item )
  scene.remove( item )
} )

window.onresize = () => {
  // camera.aspect = window.innerWidth / window.innerHeight;
  // camera.updateProjectionMatrix();
  // renderer.setSize( window.innerWidth, window.innerHeight );

  width = window.innerWidth
  height = window.innerHeight
  camera.aspect = width / height
  const target = new THREE.Vector3( 0, 0, 0 )
  const distance = camera.position.distanceTo( target )
  const fov = ( camera.fov * Math.PI ) / 180
  const viewportHeight = 2 * Math.tan( fov / 2 ) * distance
  const viewportWidth = viewportHeight * ( width / height )
  camera.updateProjectionMatrix()
  renderer.setSize( width, height )
};
window.onresize( null );
console.log( octree );

function animate () {
  requestAnimationFrame( animate );
  // controls.update( .01 );
  controls.update( 0.1 );
  renderer.render( scene, camera );
}

animate();