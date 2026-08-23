export function ProcessingOverlay() {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-pcln-lg bg-white p-6 text-center shadow-lg">
        <div
          className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-pcln-blue-100 border-t-pcln-blue-600"
          aria-hidden
        />
        <p className="mt-4 font-semibold text-pcln-blue-700">Almost done!</p>
        <p className="mt-1 text-sm text-pcln-gray-600">
          Please wait while we complete your booking. This may take a few moments — do not go back or refresh this
          page.
        </p>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-pcln-gray-100">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-pcln-blue-500" />
        </div>
        <p className="mt-2 text-xs text-pcln-gray-400">Processing booking…</p>
      </div>
    </div>
  );
}
