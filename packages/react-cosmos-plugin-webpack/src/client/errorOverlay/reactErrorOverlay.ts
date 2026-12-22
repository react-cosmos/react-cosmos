import * as ErrorOverlay from 'react-error-overlay';

type WebpackHotMiddlewareReporter = {
  useCustomOverlay: (args: {
    showProblems(type: string, object: any[]): unknown;
    clear(): unknown;
  }) => unknown;
};

type WebpackHotClientWindow = Window & {
  __webpack_hot_middleware_reporter__?: WebpackHotMiddlewareReporter;
};

const LAUNCH_EDITOR_ENDPOINT = '/_open';

export function init() {
  ErrorOverlay.startReportingRuntimeErrors({
    filename: process.env.PUBLIC_URL + '/main.js',
  });
  ErrorOverlay.setEditorHandler(errorLocation =>
    window.fetch(LAUNCH_EDITOR_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filePath: errorLocation.fileName,
        line: errorLocation.lineNumber || 1,
        column: errorLocation.colNumber || 1,
      }),
    })
  );
  setUpBuildErrorReporting();
}

export function dismiss() {
  ErrorOverlay.dismissRuntimeErrors();
}

function setUpBuildErrorReporting() {
  const clientWindow = window as WebpackHotClientWindow;
  if (clientWindow.__webpack_hot_middleware_reporter__ === undefined) {
    return;
  }

  clientWindow.__webpack_hot_middleware_reporter__.useCustomOverlay({
    showProblems(type, obj) {
      if (type !== 'errors') {
        // We might've went from errors -> warnings
        ErrorOverlay.dismissBuildError();
      } else {
        ErrorOverlay.reportBuildError(obj[0]);
      }
    },
    clear() {
      ErrorOverlay.dismissBuildError();
    },
  });
}
