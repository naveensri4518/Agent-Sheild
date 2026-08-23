const fs = require('fs');
let css = fs.readFileSync('src/app/globals.css', 'utf8');

// The issue is that standard string .replaceAll replaces the literal string.
// I need to replace '\\[' with '\\['
// Wait, in JS, the string '\\\\\\[' has 3 backslashes and a bracket? 
// No, '\\\\['.
// Let's just use regex.
// To match two backslashes followed by a bracket: /\\\\\\[/g
// To replace with one backslash followed by a bracket: '\\['

css = css.split('\\\\[').join('\\[');
css = css.split('\\\\]').join('\\]');
css = css.split('\\\\/').join('\\/');
css = css.split('\\\\.').join('\\.');
css = css.split('\\\\:').join('\\:');
fs.writeFileSync('src/app/globals.css', css);
console.log('Fixed CSS escaping completely.');
