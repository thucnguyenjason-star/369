const fs = require('fs');
let file = fs.readFileSync('src/pages/EntryForm.jsx', 'utf8');

file = file.replace(/window\.confirm\(\".*?\"\)/g, 'window.confirm("You have unsaved changes. Are you sure you want to leave?")');
file = file.replace(/<h3.*>.*?<\/h3>/g, '<h3 className="text-2xl font-bold text-slate-800">Success!</h3>');
file = file.replace(/<p className="text-slate-500 font-medium">.*?<\/p>/g, '<p className="text-slate-500 font-medium">You have completed the {period} session</p>');

fs.writeFileSync('src/pages/EntryForm.jsx', file);
