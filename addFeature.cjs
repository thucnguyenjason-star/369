const fs = require('fs');
let file = fs.readFileSync('src/pages/EntryForm.jsx', 'utf8');

if (!file.includes('handleImport')) {
  file = file.replace(/const handleSave = async \(\) => {/, 
    \const handleImport = (index) => {
    const newEntries = [...entries];
    newEntries[index] = newEntries[index - 1];
    setEntries(newEntries);
    setTimeout(() => {
      const el = document.getElementById('entry-' + index);
      if (el) {
        el.style.height = 'auto';
        el.style.height = el.scrollHeight + 'px';
        el.focus();
      }
    }, 0);
  };

  const handleSave = async () => {\
  );

  file = file.replace(/<div key={index} className="flex space-x-3 items-start">[\s\S]*?<textarea[\s\S]*?\/>\s*<\/div>/g, 
    \<div key={index} className="flex space-x-3 items-start">
              <span className="text-slate-300 font-bold w-6 text-right shrink-0 mt-3 text-sm">{index + 1}.</span>
              <div className="relative flex-1 group">
                <textarea
                  id={\entry-\\}
                  value={text}
                  onChange={(e) => handleEntryChange(index, e)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const nextInput = document.getElementById(\entry-\\);
                      if (nextInput) {
                        nextInput.focus();
                        setTimeout(() => {
                          nextInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }, 100);
                      } else {
                        e.target.blur();
                      }
                    }
                  }}
                  enterKeyHint={index === entries.length - 1 ? "done" : "next"}
                  placeholder="Type your goal here..."
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none text-[15px] text-slate-800 placeholder:text-slate-300 shadow-sm overflow-hidden min-h-[48px]"
                />
                
                {index > 0 && entries[index - 1].trim() && !text && (
                  <button
                    onClick={() => handleImport(index)}
                    className="absolute right-2 top-2 p-1.5 text-blue-400 bg-blue-50 hover:bg-blue-100 hover:text-blue-600 rounded-lg transition-all animate-in zoom-in duration-200 flex items-center justify-center"
                    title="Copy from above"
                  >
                    <ArrowDown size={18} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            </div>\
  );
}

fs.writeFileSync('src/pages/EntryForm.jsx', file);
