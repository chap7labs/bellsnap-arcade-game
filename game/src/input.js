// Keyboard and pointer input controller with 100ms action buffering in canvas space.
import { ARENA_CONFIG, clamp } from './config.js';

const ACTION_BUFFER_MS = 100;
const EDGE_KEYS = {
  Enter: 'confirm',
  KeyR: 'restart',
  KeyM: 'mute',
  KeyP: 'pause',
  Escape: 'pause',
  Digit1: 'choice0',
  Digit2: 'choice1',
  Digit3: 'choice2',
  Digit4: 'choice3',
};

export function createInputController(canvas) {
  const keysDown = new Set();
  const edgeQueue = new Set();
  const actionBuffer = {
    snap: -Infinity,
    dash: -Infinity,
  };
  const pointer = {
    x: ARENA_CONFIG.width * 0.5,
    y: ARENA_CONFIG.height * 0.5,
    active: false,
  };

  const updatePointer = (event) => {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const scaleX = ARENA_CONFIG.width / rect.width;
    const scaleY = ARENA_CONFIG.height / rect.height;
    pointer.x = clamp((event.clientX - rect.left) * scaleX, 0, ARENA_CONFIG.width);
    pointer.y = clamp((event.clientY - rect.top) * scaleY, 0, ARENA_CONFIG.height);
    pointer.active = true;
  };

  const onKeyDown = (event) => {
    const code = event.code;
    if (PREVENT_DEFAULT_CODES.has(code)) {
      event.preventDefault();
    }
    const isRepeat = keysDown.has(code);
    keysDown.add(code);
    if (!isRepeat) {
      const now = getNowMs();
      if (code === 'Space') {
        actionBuffer.snap = now;
        edgeQueue.add('confirm');
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        actionBuffer.dash = now;
      } else if (EDGE_KEYS[code]) {
        edgeQueue.add(EDGE_KEYS[code]);
      }
    }
  };

  const onKeyUp = (event) => {
    keysDown.delete(event.code);
  };

  const onMouseDown = (event) => {
    updatePointer(event);
    const now = getNowMs();
    if (event.button === 0) {
      actionBuffer.snap = now;
      edgeQueue.add('confirm');
    } else if (event.button === 2) {
      actionBuffer.dash = now;
    }
  };

  const onMouseMove = (event) => {
    updatePointer(event);
  };

  const onContextMenu = (event) => {
    event.preventDefault();
  };

  const onBlur = () => {
    keysDown.clear();
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
  }
  if (canvas) {
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('contextmenu', onContextMenu);
  }

  return {
    keysDown,
    edgeQueue,
    actionBuffer,
    pointer,
    destroy() {
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
      }
      if (canvas) {
        canvas.removeEventListener('mousedown', onMouseDown);
        canvas.removeEventListener('mousemove', onMouseMove);
        canvas.removeEventListener('contextmenu', onContextMenu);
      }
    },
  };
}

export function sampleSameFrameInput(controller, nowMs = getNowMs()) {
  const keys = controller.keysDown;
  let moveX = 0;
  let moveY = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) moveY -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) moveY += 1;

  if (moveX !== 0 && moveY !== 0) {
    const invDiag = 1 / Math.SQRT2;
    moveX *= invDiag;
    moveY *= invDiag;
  }

  const pausePressed = consumeEdge(controller.edgeQueue, 'pause');
  const restartPressed = consumeEdge(controller.edgeQueue, 'restart');
  const mutePressed = consumeEdge(controller.edgeQueue, 'mute');
  const confirmPressed = consumeEdge(controller.edgeQueue, 'confirm');
  const c0 = consumeEdge(controller.edgeQueue, 'choice0');
  const c1 = consumeEdge(controller.edgeQueue, 'choice1');
  const c2 = consumeEdge(controller.edgeQueue, 'choice2');
  const c3 = consumeEdge(controller.edgeQueue, 'choice3');
  const choiceIndex = c0 ? 0 : c1 ? 1 : c2 ? 2 : c3 ? 3 : -1;

  return {
    moveX,
    moveY,
    pointerX: controller.pointer.x,
    pointerY: controller.pointer.y,
    pointerActive: controller.pointer.active,
    snapBuffered: nowMs - controller.actionBuffer.snap <= ACTION_BUFFER_MS,
    dashBuffered: nowMs - controller.actionBuffer.dash <= ACTION_BUFFER_MS,
    pausePressed,
    restartPressed,
    mutePressed,
    confirmPressed,
    choiceIndex,
  };
}

export function consumeBufferedAction(controller, actionName, nowMs = getNowMs()) {
  const stamped = controller.actionBuffer[actionName];
  if (typeof stamped !== 'number') {
    return false;
  }
  if (nowMs - stamped <= ACTION_BUFFER_MS) {
    controller.actionBuffer[actionName] = -Infinity;
    return true;
  }
  return false;
}

const PREVENT_DEFAULT_CODES = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

function consumeEdge(edgeQueue, name) {
  if (!edgeQueue.has(name)) {
    return false;
  }
  edgeQueue.delete(name);
  return true;
}

function getNowMs() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}
