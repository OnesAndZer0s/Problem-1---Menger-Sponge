import { BoxGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, MeshStandardMaterial, Object3D, Vector3 } from "three";

const SIZE = 8192 * 8;
const MAX_DEPTH = 9;

export class MengerSponge {
  root: MengerSpongeNode;
  geometry: BoxGeometry;
  material: MeshLambertMaterial;
  mesh: InstancedMesh<BoxGeometry, any, import( "three" ).InstancedMeshEventMap>;
  static HIDDEN_MATRIX = new Matrix4().makeScale( 0.01, 0.01, 0.01 )

  constructor ( m: Object3D ) {
    // get size
    this.geometry = new BoxGeometry( 1, 1, 1 );
    this.material = new MeshLambertMaterial( { color: 0x0088ff } );
    this.mesh = new InstancedMesh( this.geometry, this.material, SIZE );
    this.mesh.instanceMatrix.setUsage( DynamicDrawUsage );
    // set all instances to hidden
    for ( var i = 0; i < SIZE; i++ ) {
      this.mesh.setMatrixAt( i, MengerSponge.HIDDEN_MATRIX );
    }

    this.root = new MengerSpongeNode( 0, m );
    // this.updateInstances();


    this.root.split();
    this.updateInstances();
  }

  updateLOD ( camera: Object3D ) {
    // console.log( this.root )

    this.root.updateDistance( camera );
    this.updateInstances();

  }

  updateInstances () {
    let index = 0;
    const stack: MengerSpongeNode[] = [ this.root ];
    var up = false;
    for ( var i = 0; i < SIZE; i++ ) {
      this.mesh.setMatrixAt( i, MengerSponge.HIDDEN_MATRIX );
    }

    while ( stack.length > 0 ) {
      const node = stack.pop()!;
      if ( node.children == null ) {
        // console.log( node );
        node.m.updateMatrix();

        this.mesh.setMatrixAt( index, node.m.matrix );
        up = true;
        index++;
      }
      else {
        // this.mesh.setMatrixAt( index, MengerSponge.HIDDEN_MATRIX );
        stack.push( ...node.children );
      }
    }

    if ( up ) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

}

class MengerSpongeNode {
  children: MengerSpongeNode[] | null;
  depth: number;
  m: Object3D;

  constructor ( depth: number, m: Object3D ) {
    this.depth = depth;
    this.children = null;
    this.m = m;
  }

  split () {
    if ( this.depth >= MAX_DEPTH ) return; // max depth reached
    if ( this.children !== null ) return; // already split

    this.children = [];
    // console.log( this );
    const newSize = this.m.scale.x / 3;
    for ( var x = -1; x <= 1; x++ ) {
      for ( var y = -1; y <= 1; y++ ) {
        for ( var z = -1; z <= 1; z++ ) {
          if ( Math.abs( x ) + Math.abs( y ) + Math.abs( z ) > 1 ) {
            var newM = new Object3D()
            newM.position.set( this.m.position.x + x * newSize, this.m.position.y + y * newSize, this.m.position.z + z * newSize );
            newM.scale.set( newSize, newSize, newSize );
            // newM.applyMatrix4( this.m.matrix );
            // newM.updateMatrix();

            this.children.push( new MengerSpongeNode( this.depth + 1, newM ) );
          }
        }
      }
    }
  }

  unsplit () {
    if ( this.children === null ) return; // already unsplit

    // this.children.forEach( child => child.unsplit() );
    this.children = null;

  }




  updateDistance ( camera: Object3D ) {


    const distance = Math.abs( camera.position.manhattanDistanceTo( this.m.position ) );
    var dist: boolean = distance < 1000 * ( 1 / ( 3 ** this.depth ) )
    if ( dist && this.children === null ) {
      this.split();


    }
    else if ( !dist && this.children !== null ) {
      this.unsplit();
    }

    if ( this.children !== null ) {
      this.children.forEach( child => child.updateDistance( camera ) );
    }
  }


}