const fs = require('fs');
let file = fs.readFileSync('src/pages/EntryForm.jsx', 'utf8');

// 1. Update handleImport
file = file.replace(/const handleImport = \(index\) => \{[\s\S]*?newEntries\[index - 1\];/m, 
\const handleImport = (index) => {
    const newEntries = [...entries];
    if (index === 0) {
      newEntries[index] = goal.content;
    } else {
      newEntries[index] = newEntries[index - 1];
    }\
);

// 2. Update the condition for showing the import button
file = file.replace(/\{index > 0 && entries\[index - 1\]\.trim\(\) && !text && \(/,
  \{(index > 0 ? (entries[index - 1].trim() && !text) : (!text && goal?.content)) && (\
);

// 3. Add Goal display block above "Write this goal X times"
file = file.replace(/<div className="space-y-4">\s*<p className="text-sm font-semibold text-slate-600">/m,
\<div className="bg-blue-50/50 rounded-2xl p-4 border border-blue-100">
        <h3 className="text-xs font-bold text-blue-800 uppercase tracking-wider mb-2">Your Goal</h3>
        <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
          {goal.content}
        </div>
      </div>

      <div className="space-y-4">
        <p className="text-sm font-semibold text-slate-600">\
);

fs.writeFileSync('src/pages/EntryForm.jsx', file);
