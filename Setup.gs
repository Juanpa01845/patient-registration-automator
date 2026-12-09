function install() {
  uninstall();
  ScriptApp.newTrigger('processEmails').timeBased().everyMinutes(CONFIG.INTERVAL_MINUTES).create();
  getLabel_(CONFIG.PROCESSED_LABEL);
  getLabel_(CONFIG.REVIEW_LABEL);
  const log = getLogSheet_();
  Logger.log('Listo. Se revisará el correo cada ' + CONFIG.INTERVAL_MINUTES + ' minutos.');
  Logger.log('Registro de correos procesados: ' + log.getParent().getUrl());
  checkSetup();
}
 
function uninstall() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'processEmails')
    .forEach(t => ScriptApp.deleteTrigger(t));
}
 
function checkSetup() {
  const year = new Date().getFullYear();
  for (let month = 0; month < 12; month++) {
    const sheet = getMonthSheet(new Date(year, month, 15));
    const layout = readLayout_(sheet);
    Logger.log(sheet.getName() + ': encabezados en la fila ' + layout.headerRow + ', columnas ' +
               JSON.stringify(layout.columns));
  }
}
 
