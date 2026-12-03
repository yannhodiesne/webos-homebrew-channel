// https://www.ietf.org/rfc/rfc3986.txt - page 50
interface URLParts {
  scheme: string;
  authority: string;
  path: string;
  query: string | undefined;
  fragment: string | undefined;
}

function parseURL(url: string): URLParts {
  var re = new RegExp("^(([^:/?#]+):)?(//([^/?#]*))?([^?#]*)(\\?([^#]*))?(#(.*))?");
  var res = url.match(re);
  if (!res) throw new Error("URL did not match RFC 3986 pattern: " + url);
  return {
    scheme: res[2] || '',
    authority: res[4] || '',
    path: res[5] || '',
    query: res[7],
    fragment: res[9],
  };
}

/**
 * Resolve URL url based off URL base (equivalent API to nodejs url.resolve with
 * arguments flipped)
 */
function resolveURL(url: string, base: string): string {
  var p1 = parseURL(url);
  var p2 = parseURL(base);

  if (p1.scheme) return url;

  if (p1.path.indexOf('/') == 0) {
    return p2.scheme + '://' + p2.authority + p1.path + (p1.query ? '?' + p1.query : '');
  } else {
    var b = (p2.path.lastIndexOf('/') != -1) ? p2.path.substring(0, p2.path.lastIndexOf('/')) : p2.path;
    return p2.scheme + '://' + p2.authority + b + '/' + p1.path + (p1.query ? '?' + p1.query : '');
  }
}

function test() {
  // Some quick testcases...
  var testCases = [
    ['test', 'https://google.com', 'https://google.com/test'],
    ['/test', 'https://google.com', 'https://google.com/test'],
    ['test', 'https://google.com/a', 'https://google.com/test'],
    ['/test', 'https://google.com/a', 'https://google.com/test'],
    ['test', 'https://google.com/a/', 'https://google.com/a/test'],
    ['/test', 'https://google.com/a/', 'https://google.com/test'],
    ['test', 'https://google.com/a/b', 'https://google.com/a/test'],
    ['/test', 'https://google.com/a/b', 'https://google.com/test'],
    ['test', 'https://google.com/a/b/', 'https://google.com/a/b/test'],
    ['/test', 'https://google.com/a/b/', 'https://google.com/test'],
    ['https://google.com', 'https://google.com', 'https://google.com'],
    ['/?abc', 'https://google.com', 'https://google.com/?abc'],
    ['/test?abc=2', 'https://google.com/ddd?a=23', 'https://google.com/test?abc=2'],
  ];

  testCases.forEach(function (t: any) {
    var u1 = t[0];
    var u2 = t[1];
    var r = t[2];
    var res = resolveURL(t[0], t[1]);
    console.info(t[0], t[1], res, res == t[2]);
  });
}

export = {
  parseURL: parseURL,
  resolveURL: resolveURL,
  test: test,
};
