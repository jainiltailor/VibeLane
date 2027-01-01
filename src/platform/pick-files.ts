const AUDIO_EXTENSION = /\.(mp3|m4a|aac|wav|flac|ogg|oga|opus|weba|webm)$/i;

export function isAudioFile(file: File): boolean {
  return file.type.startsWith('audio/') || AUDIO_EXTENSION.test(file.name);
}

/** Phones rarely support choosing a whole folder, so only offer it on computers. */
export function canPickFolder(): boolean {
  return (
    typeof document !== 'undefined' &&
    'webkitdirectory' in HTMLInputElement.prototype &&
    !matchMedia('(pointer: coarse)').matches
  );
}

/** Opens the device's file picker. Resolves to an empty list if the driver cancels. */
export function pickAudioFiles(kind: 'files' | 'folder'): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    if (kind === 'folder') input.webkitdirectory = true;
    else input.accept = 'audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus';
    // Safari can lose the choice if the input isn't on the page.
    input.hidden = true;
    document.body.append(input);
    const finish = (files: File[]) => {
      input.remove();
      resolve(files);
    };
    input.addEventListener('change', () => finish([...(input.files ?? [])].filter(isAudioFile)));
    input.addEventListener('cancel', () => finish([]));
    input.click();
  });
}
