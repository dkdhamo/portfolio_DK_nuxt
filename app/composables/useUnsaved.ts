/** Asks before the owner leaves a page with unsaved edits. */
export function useUnsaved(dirty: Ref<boolean>) {
  const warn = (event: BeforeUnloadEvent) => { if (dirty.value) { event.preventDefault(); event.returnValue = true } }
  onBeforeRouteLeave(() => !dirty.value || confirm('Leave without saving your changes?'))
  onMounted(() => addEventListener('beforeunload', warn))
  onBeforeUnmount(() => removeEventListener('beforeunload', warn))
}
