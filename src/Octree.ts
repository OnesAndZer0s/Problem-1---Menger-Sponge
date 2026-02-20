
import { Box3, Box3Helper, Color, Scene, Vector3 } from "three";

type posHaver = { position: Vector3 };


export class Octree<T extends posHaver> {

  root: OctreeNode<T>;
  items = new Set<T>();



  constructor ( boundingBox: Box3 ) {
    this.root = new OctreeNode<T>( boundingBox );
  }

  add ( item: T ) {
    this.items.add( item );
    this.root.add( item );
  }

  remove ( item: T ) {
    this.items.delete( item );
    this._removeRecursive( this.root, item );

  }

  private _removeRecursive ( node: OctreeNode<T>, item: T ) {
    const index = node.children.findIndex( child => child === item );
    if ( index !== -1 ) {
      node.children.splice( index, 1 );
      return true;
    }
    for ( const child of node.children ) {
      if ( child instanceof OctreeNode ) {
        if ( this._removeRecursive( child, item ) ) {
          return true;
        }
      }
    }
    return false;
  }

  query ( boundingBox: Box3 ): T[] {
    return this._queryRecursive( this.root, boundingBox );
  }

  private _queryRecursive ( node: OctreeNode<T>, boundingBox: Box3 ): T[] {
    const results: T[] = [];
    if ( node.boundingBox.intersectsBox( boundingBox ) ) {
      for ( const child of node.children ) {
        if ( child instanceof OctreeNode ) {
          results.push( ...this._queryRecursive( child, boundingBox ) );
        }
        else {
          if ( boundingBox.containsPoint( child.position ) ) {
            results.push( child );
          }
        }
      }
    }
    return results;
  }


  addDebugHelpers ( scene: Scene ) {
    this._addDebugHelpersRecursive( this.root, scene );
  }

  private _addDebugHelpersRecursive ( node: OctreeNode<T>, scene: Scene ) {
    if ( !node._debugWireframe ) {

      let helper = new Box3Helper( node.boundingBox, 0x000000 );
      node._debugWireframe = helper;

      scene.add( node._debugWireframe );
    }
    for ( const child of node.children ) {
      if ( child instanceof OctreeNode )
        this._addDebugHelpersRecursive( child, scene );
    }
  }

  remoeDebugHelpers ( scene: Scene ) {
    this._removeDebugHelpersRecursive( this.root, scene );
  }

  private _removeDebugHelpersRecursive ( node: OctreeNode<T>, scene: Scene ) {
    if ( node._debugWireframe ) {
      scene.remove( node._debugWireframe );
      node._debugWireframe = null;
    }
    for ( const child of node.children ) {
      if ( child instanceof OctreeNode )
        this._removeDebugHelpersRecursive( child, scene );
    }
  }


}


class OctreeNode<T extends posHaver> {

  children: ( OctreeNode<T> | T )[]
  boundingBox: Box3
  position: Vector3;


  _debugWireframe: Box3Helper | null = null;

  constructor ( boundingBox: Box3 ) {
    this.children = [];
    this.boundingBox = boundingBox;
  }

  add ( item: T ) {
    // if we don't have 8 children yet, just add the item to this node
    if ( this.children.length < 8 ) {
      this.children.push( item );
      if ( this.children.length === 8 ) {
        this._split();
      }
    }
    else {
      // we have 8 children, so we need to find the correct child to add the item to
      for ( const child of this.children ) {
        if ( child instanceof OctreeNode ) {
          if ( child.boundingBox.containsPoint( item.position ) ) {
            child.add( item );
            return;
          }
        }
      }

    }
  }

  _split () {
    const { min, max } = this.boundingBox;
    const center = this.boundingBox.getCenter( new Vector3() );
    const kids = Array.from( this.children );
    const octants = [
      new Box3( min, center ),
      new Box3( new Vector3( center.x, min.y, min.z ), new Vector3( max.x, center.y, center.z ) ),
      new Box3( new Vector3( min.x, center.y, min.z ), new Vector3( center.x, max.y, center.z ) ),
      new Box3( new Vector3( center.x, center.y, min.z ), new Vector3( max.x, max.y, center.z ) ),
      new Box3( new Vector3( min.x, min.y, center.z ), new Vector3( center.x, center.y, max.z ) ),
      new Box3( new Vector3( center.x, min.y, center.z ), new Vector3( max.x, center.y, max.z ) ),
      new Box3( new Vector3( min.x, center.y, center.z ), new Vector3( center.x, max.y, max.z ) ),
      new Box3( center, max )
    ];

    this.children = [];
    for ( const octant of octants ) {
      this.children.push( new OctreeNode<T>( octant ) );
    }

    for ( const kid of kids ) {
      if ( !( kid instanceof OctreeNode ) ) {

        this.add( kid );

      }
    }
  }


}
