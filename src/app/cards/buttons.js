// ---------- The card box's buttons on the page, and adding a dance ----------
setupCardImport();
$('dancesOpen').onclick = $('nowBtn').onclick = $('dancesBtn').onclick = () => cardBox.open();
$('addNew').onclick = () => { $('cardBox').close(); $('newDance').click(); setEditing(true); $('tabEditor').click(); };
$('addText').onclick = () => { $('cardBox').close(); setEditing(true); $('tabText').click(); $('danceText').focus(); };
