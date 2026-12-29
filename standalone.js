const fs = require('fs');
let h = fs.readFileSync('site/index.html', 'utf8');
h =
  h.replace(/<script src="(\w+\.js)"><\/script>/g, (_, f) => () => 0) &&
  fs.readFileSync('site/index.html', 'utf8').replace(
    /<script src="(\w+\.js)"><\/script>/g,
    (_, f) =>
      '<script>\n' + fs.readFileSync('site/' + f, 'utf8').replace(/<\/script/g, '<\\/script') + '\n</script>'
  );
fs.writeFileSync('xadrez-na-mesa.html', h);
console.log((h.length / 1e6).toFixed(1) + ' MB');
