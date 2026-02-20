import {
  Controls,
  Euler,
  MathUtils,
  Object3D,
  Object3DEventMap,
  Spherical,
  Vector3
} from 'three';



const _euler = new Euler( 0, 0, 0, 'YXZ' );
const _vector = new Vector3();

/**
 * Fires when the user moves the mouse.
 *
 * @event PointerLockControls#change
 * @type {Object}
 */
const _changeEvent = { type: 'change' };

/**
 * Fires when the pointer lock status is "locked" (in other words: the mouse is captured).
 *
 * @event PointerLockControls#lock
 * @type {Object}
 */
const _lockEvent = { type: 'lock' };

/**
 * Fires when the pointer lock status is "unlocked" (in other words: the mouse is not captured anymore).
 *
 * @event PointerLockControls#unlock
 * @type {Object}
 */
const _unlockEvent = { type: 'unlock' };

const _MOUSE_SENSITIVITY = 2;
const _PI_2 = Math.PI / 2;


const _lookDirection = new Vector3();
const _spherical = new Spherical();
const _target = new Vector3();
const _targetPosition = new Vector3();

/**
 * This class is an alternative implementation of {@link FlyControls}.
 *
 * @augments Controls
 * @three_import import { CustomControls } from 'three/addons/controls/FirstPersonControls.js';
 */
class CustomControls extends Controls<{}> {
  /**
 * The movement speed.
 *
 * @type {number}
 * @default 1
 */
  movementSpeed: number = 1.0;

  /**
 * The look around speed.
 *
 * @type {number}
 * @default 0.005
 */
  lookSpeed = 0.005;

  /**
* Whether it's possible to vertically look around or not.
*
* @type {boolean}
* @default true
*/
  lookVertical = true;


  /**
   * Whether the camera is automatically moved forward or not.
   *
   * @type {boolean}
   * @default false
   */
  autoForward = false;

  /**
* Whether it's possible to look around or not.
*
* @type {boolean}
* @default true
*/
  activeLook = true;

  /**
   * Whether or not the camera's height influences the forward movement speed.
   * Use the properties `heightCoef`, `heightMin` and `heightMax` for configuration.
   *
   * @type {boolean}
   * @default false
   */
  heightSpeed = false;

  /**
   * Determines how much faster the camera moves when it's y-component is near `heightMax`.
   *
   * @type {number}
   * @default 1
   */
  heightCoef = 1.0;

  /**
   * Lower camera height limit used for movement speed adjustment.
   *
   * @type {number}
   * @default 0
   */
  heightMin = 0.0;

  /**
   * Upper camera height limit used for movement speed adjustment.
   *
   * @type {number}
   * @default 1
   */
  heightMax = 1.0;

  /**
   * Whether or not looking around is vertically constrained by `verticalMin` and `verticalMax`.
   *
   * @type {boolean}
   * @default false
   */
  constrainVertical = false;

  /**
   * How far you can vertically look around, lower limit. Range is `0` to `Math.PI` in radians.
   *
   * @type {number}
   * @default 0
   */
  verticalMin = 0;

  /**
   * How far you can vertically look around, upper limit. Range is `0` to `Math.PI` in radians.
   *
   * @type {number}
   * @default 0
   */
  verticalMax = Math.PI;

  /**
   * Whether the mouse is pressed down or not.
   *
   * @type {boolean}
   * @readonly
   * @default false
   */
  mouseDragOn = false;

  // internals

  private _autoSpeedFactor = 0.0;

  private _pointerX = 0;
  private _pointerY = 0;

  private _moveForward = false;
  private _moveBackward = false;
  private _moveLeft = false;
  private _moveRight = false;

  private _viewHalfX = 0;
  private _viewHalfY = 0;

  private _lat = 0;
  private _lon = 0;
  private _onContextMenu: any;
  private _onKeyDown: any;
  private _onKeyUp: any;
  private _moveUp: any;
  private _moveDown: any;
  private _onMouseMove: any;
  private _onPointerlockChange: any;
  private _onPointerlockError: any;


  /**
   * Constructs a new controls instance.
   *
   * @param {Object3D} object - The object that is managed by the controls.
   * @param {?HTMLElement} domElement - The HTML element used for event listeners.
   */
  constructor ( object: Object3D<Object3DEventMap>, domElement?: HTMLElement ) {

    super( object, domElement );


    // event listeners

    this._onMouseMove = onMouseMove.bind( this );
    this._onPointerlockChange = onPointerlockChange.bind( this );
    this._onPointerlockError = onPointerlockError.bind( this );


    // this._onPointerMove = onPointerMove.bind( this );
    // this._onPointerDown = onPointerDown.bind( this );
    // this._onPointerUp = onPointerUp.bind( this );
    this._onContextMenu = onContextMenu.bind( this );
    this._onKeyDown = onKeyDown.bind( this );
    this._onKeyUp = onKeyUp.bind( this );

    //

    if ( domElement !== null ) {

      this.connect( domElement );

      this.handleResize();

    }

    this._setOrientation();

  }

  connect ( element: HTMLElement ) {

    super.connect( element );

    window.addEventListener( 'keydown', this._onKeyDown );
    window.addEventListener( 'keyup', this._onKeyUp );


    this.domElement.ownerDocument.addEventListener( 'mousemove', this._onMouseMove );
    this.domElement.ownerDocument.addEventListener( 'pointerlockchange', this._onPointerlockChange );
    this.domElement.ownerDocument.addEventListener( 'pointerlockerror', this._onPointerlockError );
    this.domElement.addEventListener( 'contextmenu', this._onContextMenu );

  }

  disconnect () {

    window.removeEventListener( 'keydown', this._onKeyDown );
    window.removeEventListener( 'keyup', this._onKeyUp );

    this.domElement.ownerDocument.removeEventListener( 'mousemove', this._onMouseMove );
    this.domElement.ownerDocument.removeEventListener( 'pointerlockchange', this._onPointerlockChange );
    this.domElement.ownerDocument.removeEventListener( 'pointerlockerror', this._onPointerlockError );


    this.domElement.removeEventListener( 'contextmenu', this._onContextMenu );

  }

  dispose () {

    this.disconnect();

  }

  /**
 * Activates the pointer lock.
 *
 * @param {boolean} [unadjustedMovement=false] - Disables OS-level adjustment for mouse acceleration, and accesses raw mouse input instead.
 * Setting it to true will disable mouse acceleration.
 */
  lock ( unadjustedMovement = false ) {

    this.domElement.requestPointerLock( {
      unadjustedMovement
    } );

  }

  /**
   * Exits the pointer lock.
   */
  unlock () {

    this.domElement.ownerDocument.exitPointerLock();

  }
  /**
   * Must be called if the application window is resized.
   */
  handleResize () {

    if ( this.domElement instanceof HTMLDocument ) {

      this._viewHalfX = window.innerWidth / 2;
      this._viewHalfY = window.innerHeight / 2;

    } else {

      this._viewHalfX = ( this.domElement as HTMLElement ).offsetWidth / 2;
      this._viewHalfY = ( this.domElement as HTMLElement ).offsetHeight / 2;

    }

  }

  /**
   * Rotates the camera towards the defined target position.
   *
   * @param {number|Vector3} x - The x coordinate of the target position or alternatively a vector representing the target position.
   * @param {number} y - The y coordinate of the target position.
   * @param {number} z - The z coordinate of the target position.
   * @return {FirstPersonControls} A reference to this controls.
   */
  lookAt ( x: number | Vector3, y: number, z: number ) {

    if ( x instanceof Vector3 ) {

      _target.copy( x );

    } else {

      _target.set( x, y, z );

    }

    this.object.lookAt( _target );

    this._setOrientation();

    return this;

  }

  update ( delta: number ) {

    if ( this.enabled === false ) return;

    if ( this.heightSpeed ) {

      const y = MathUtils.clamp( this.object.position.y, this.heightMin, this.heightMax );
      const heightDelta = y - this.heightMin;

      this._autoSpeedFactor = delta * ( heightDelta * this.heightCoef );

    } else {

      this._autoSpeedFactor = 0.0;

    }

    const actualMoveSpeed = delta * this.movementSpeed;

    if ( this._moveForward || ( this.autoForward && !this._moveBackward ) ) this.object.translateZ( - ( actualMoveSpeed + this._autoSpeedFactor ) );
    if ( this._moveBackward ) this.object.translateZ( actualMoveSpeed );

    if ( this._moveLeft ) this.object.translateX( - actualMoveSpeed );
    if ( this._moveRight ) this.object.translateX( actualMoveSpeed );

    if ( this._moveUp ) this.object.translateY( actualMoveSpeed );
    if ( this._moveDown ) this.object.translateY( - actualMoveSpeed );

    let actualLookSpeed = delta * this.lookSpeed;

    // if ( !this.activeLook ) {

    //   actualLookSpeed = 0;

    // }

    let verticalLookRatio = 1;

    if ( this.constrainVertical ) {

      verticalLookRatio = Math.PI / ( this.verticalMax - this.verticalMin );

    }

    // this._lon -= this._pointerX * actualLookSpeed;
    // if ( this.lookVertical ) this._lat -= this._pointerY * actualLookSpeed * verticalLookRatio;

    this._lat = Math.max( - 85, Math.min( 85, this._lat ) );

    let phi = MathUtils.degToRad( 90 - this._lat );
    const theta = MathUtils.degToRad( this._lon );

    if ( this.constrainVertical ) {

      phi = MathUtils.mapLinear( phi, 0, Math.PI, this.verticalMin, this.verticalMax );

    }

    const position = this.object.position;

    _targetPosition.setFromSphericalCoords( 1, phi, theta ).add( position );

    this.object.lookAt( _targetPosition );

  }

  _setOrientation () {

    const quaternion = this.object.quaternion;

    _lookDirection.set( 0, 0, - 1 ).applyQuaternion( quaternion );
    _spherical.setFromVector3( _lookDirection );

    this._lat = 90 - MathUtils.radToDeg( _spherical.phi );
    this._lon = MathUtils.radToDeg( _spherical.theta );

  }


  /**
 * Returns the look direction of the camera.
 *
 * @param {Vector3} v - The target vector that is used to store the method's result.
 * @return {Vector3} The normalized direction vector.
 */
  getDirection ( v: Vector3 ) {

    return v.set( 0, 0, - 1 ).applyQuaternion( this.object.quaternion );

  }

  /**
   * Moves the camera forward parallel to the xz-plane. Assumes camera.up is y-up.
   *
   * @param {number} distance - The signed distance.
   */
  moveForward ( distance: number ) {

    if ( this.enabled === false ) return;

    // move forward parallel to the xz-plane
    // assumes camera.up is y-up

    const camera = this.object;

    _vector.setFromMatrixColumn( camera.matrix, 0 );

    _vector.crossVectors( camera.up, _vector );

    camera.position.addScaledVector( _vector, distance );

  }

  /**
   * Moves the camera sidewards parallel to the xz-plane.
   *
   * @param {number} distance - The signed distance.
   */
  moveRight ( distance: number ) {

    if ( this.enabled === false ) return;

    const camera = this.object;

    _vector.setFromMatrixColumn( camera.matrix, 0 );

    camera.position.addScaledVector( _vector, distance );

  }


}


function onKeyDown ( event: KeyboardEvent ) {

  switch ( event.code ) {

    case 'ArrowUp':
    case 'KeyW': this._moveForward = true; break;

    case 'ArrowLeft':
    case 'KeyA': this._moveLeft = true; break;

    case 'ArrowDown':
    case 'KeyS': this._moveBackward = true; break;

    case 'ArrowRight':
    case 'KeyD': this._moveRight = true; break;

    case 'KeyR': this._moveUp = true; break;
    case 'KeyF': this._moveDown = true; break;

  }

}

function onKeyUp ( event: KeyboardEvent ) {

  switch ( event.code ) {

    case 'ArrowUp':
    case 'KeyW': this._moveForward = false; break;

    case 'ArrowLeft':
    case 'KeyA': this._moveLeft = false; break;

    case 'ArrowDown':
    case 'KeyS': this._moveBackward = false; break;

    case 'ArrowRight':
    case 'KeyD': this._moveRight = false; break;

    case 'KeyR': this._moveUp = false; break;
    case 'KeyF': this._moveDown = false; break;

  }

}

function onContextMenu ( event: Event ) {

  if ( this.enabled === false ) return;

  event.preventDefault();

}

export { CustomControls };


// event listeners

function onMouseMove ( event: PointerEvent ) {

  if ( this.enabled === false || this.isLocked === false ) return;

  this._lon -= event.movementX * _MOUSE_SENSITIVITY * this.lookSpeed;
  if ( this.lookVertical ) this._lat -= event.movementY * _MOUSE_SENSITIVITY * this.lookSpeed;

  this._lat = Math.max( - 85, Math.min( 85, this._lat ) );
  this.dispatchEvent( _changeEvent );

}

function onPointerlockChange () {

  if ( this.domElement.ownerDocument.pointerLockElement === this.domElement ) {

    this.dispatchEvent( _lockEvent );

    this.isLocked = true;

  } else {

    this.dispatchEvent( _unlockEvent );

    this.isLocked = false;

  }

}

function onPointerlockError () {

  console.error( 'THREE.PointerLockControls: Unable to use Pointer Lock API' );

}