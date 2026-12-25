/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PickedDriveDoc {
  id: string;
  name: string;
  mimeType: string;
  url?: string;
}

interface GooglePickerResponse {
  action: string;
  docs?: Array<{
    id: string;
    name: string;
    mimeType: string;
    url?: string;
  }>;
}

declare global {
  interface Window {
    gapi?: {
      load: (name: string, options: { callback: () => void; onerror?: () => void }) => void;
    };
    google?: {
      picker?: {
        ViewId: { DOCS: string };
        Action: { PICKED: string; CANCEL: string };
        PickerBuilder: new () => {
          addView: (viewId: string) => unknown;
          setOAuthToken: (token: string) => unknown;
          setCallback: (cb: (data: GooglePickerResponse) => void) => unknown;
          setOrigin: (origin: string) => unknown;
          build: () => { setVisible: (visible: boolean) => void };
        };
      };
    };
  }
}

function loadPickerLibrary(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.picker) {
      resolve();
      return;
    }

    const waitForGapi = (attempts = 0) => {
      if (window.gapi) {
        window.gapi.load('picker', {
          callback: () => resolve(),
          onerror: () => reject(new Error('Failed to load Google Picker library.'))
        });
        return;
      }
      if (attempts > 30) {
        reject(new Error('Google Picker script did not finish loading. Refresh and try again.'));
        return;
      }
      setTimeout(() => waitForGapi(attempts + 1), 150);
    };

    waitForGapi();
  });
}

/**
 * Opens the official client-side Google Picker widget using the user's OAuth token.
 * No developer key is used (per Workspace Picker guidelines).
 */
export async function openGooglePicker(
  accessToken: string,
  onPicked: (docs: PickedDriveDoc[]) => void
): Promise<void> {
  await loadPickerLibrary();
  const pickerApi = window.google?.picker;
  if (!pickerApi) {
    throw new Error('Google Picker is unavailable in this browser context.');
  }

  const pickerOrigin =
    window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0
      ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
      : window.location.origin;

  const builder = new pickerApi.PickerBuilder();
  builder.addView(pickerApi.ViewId.DOCS);
  builder.setOAuthToken(accessToken);
  builder.setOrigin(pickerOrigin);
  builder.setCallback((data: GooglePickerResponse) => {
    if (data.action === pickerApi.Action.PICKED && data.docs) {
      onPicked(
        data.docs.map(d => ({
          id: d.id,
          name: d.name,
          mimeType: d.mimeType,
          url: d.url
        }))
      );
    }
  });
  const picker = builder.build();
  picker.setVisible(true);
}
