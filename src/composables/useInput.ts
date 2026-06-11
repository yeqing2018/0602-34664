import { onMounted, onUnmounted, ref } from 'vue';

export function useInput() {
  const keys = ref<Record<string, boolean>>({});
  const mouseButtons = ref<Record<number, boolean>>({});
  const mouseMovement = ref({ x: 0, y: 0 });
  const isPointerLocked = ref(false);

  function onKeyDown(e: KeyboardEvent) {
    keys.value[e.code] = true;
  }

  function onKeyUp(e: KeyboardEvent) {
    keys.value[e.code] = false;
  }

  function onMouseDown(e: MouseEvent) {
    mouseButtons.value[e.button] = true;
  }

  function onMouseUp(e: MouseEvent) {
    mouseButtons.value[e.button] = false;
  }

  function onMouseMove(e: MouseEvent) {
    if (document.pointerLockElement) {
      mouseMovement.value.x += e.movementX;
      mouseMovement.value.y += e.movementY;
    }
  }

  function onPointerLockChange() {
    isPointerLocked.value = !!document.pointerLockElement;
  }

  function consumeMouseMovement() {
    const movement = { ...mouseMovement.value };
    mouseMovement.value = { x: 0, y: 0 };
    return movement;
  }

  function isKeyPressed(code: string): boolean {
    return !!keys.value[code];
  }

  function isMouseButtonPressed(button: number): boolean {
    return !!mouseButtons.value[button];
  }

  function requestPointerLock(element: HTMLElement) {
    element.requestPointerLock();
  }

  function exitPointerLock() {
    document.exitPointerLock();
  }

  onMounted(() => {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    document.addEventListener('pointerlockchange', onPointerLockChange);
  });

  onUnmounted(() => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('pointerlockchange', onPointerLockChange);
  });

  return {
    keys,
    mouseButtons,
    isPointerLocked,
    isKeyPressed,
    isMouseButtonPressed,
    consumeMouseMovement,
    requestPointerLock,
    exitPointerLock,
  };
}
