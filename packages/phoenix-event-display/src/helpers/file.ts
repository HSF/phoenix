/**
 * Save and download file with the given data.
 * @param data String data or Blob to save in the file.
 * @param fileName Name of the downloaded file.
 * @param contentType Content type of the file.
 */
export const saveFile = (
  data: string | Blob,
  fileName: string,
  contentType: string = 'application/json',
) => {
  const blob =
    data instanceof Blob ? data : new Blob([data], { type: contentType });
  const tempAnchor = document.createElement('a');
  tempAnchor.style.display = 'none';
  const objectUrl = URL.createObjectURL(blob);
  tempAnchor.href = objectUrl;
  tempAnchor.download = fileName;
  tempAnchor.click();
  tempAnchor.remove();
  // The download is started asynchronously by the click above, so revoking
  // synchronously here can cancel it. Release the URL on the next tick, once
  // the browser has taken its own reference to the blob.
  setTimeout(() => URL.revokeObjectURL(objectUrl));
};

/**
 * Load a file from user by mocking an input element.
 * @param onFileRead Callback when the file is read.
 * @param contentType Content type of the file. Default 'application/json'.
 */
export const loadFile = (
  onFileRead: (data: string) => void,
  contentType: string = 'application/json',
) => {
  // Create a mock input file element and use that to read the file
  const inputFile = document.createElement('input');
  document.body.appendChild(inputFile);
  inputFile.type = 'file';
  inputFile.accept = contentType;

  const cleanup = () => {
    inputFile.remove();
  };

  inputFile.onclick = (e: any) => {
    e.target.value = '';
  };

  inputFile.oncancel = cleanup;

  inputFile.addEventListener('invalid', (e) => {
    console.log(JSON.stringify(e));
  });

  const fileSelected = (e: any) => {
    const configFile = e.target?.files?.[0];
    if (!configFile) {
      cleanup();
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target && e.target.result) {
        onFileRead?.(e.target.result.toString());
      }
      cleanup();
    };
    reader.onerror = () => {
      cleanup();
    };
    reader.readAsText(configFile);
  };

  inputFile.oninput = fileSelected;
  // inputFile.onchange = fileSelected;
  inputFile.click();
};
