const SAMPLE_EMAILS_ = [
  'PACIENTE: CARLOS ANDRES PEREZ GOMEZ\nEDAD: 68 AÑOS\nID: 16500000\nFN: 04/10/1957\nDR: RAMIREZ\n' +
  'MOTIVO: maxilar sup para evaluar zona de 11 para implante tomar medidas y ver estado óseo, evaluar estado de\n' +
  'dientes y destacar hallazgos de importancia',
  'NOMBRE: LUCAS MARTIN TORRES DIAZ\nID : 1.114.000.111\nEDAD: 10 AÑOS\nFN: 08/08/2015\nDR: ANA MORALES\n' +
  'MOTIVO:  valorar estado dienteS 12-11-21-22 , evaluar conductos y descartar fractura\n' +
  'ANY 412000000\nCLAVE: Abc123456',
  'PACIENTE: MARTA LUCIA RIOS CASTRO\nCC: 38600000\nFN: 22/01/1978\nEDAD:48 AÑOS\nDRA: LAURA ARCE\n' +
  'MOTIVO: Valorar estado óseo y de dientes presentes a nivel de maxilar superior',
  'motibo: rx panoramica\nfecha naciemiento: 3-5.90\npasiente: jose luis vera\nDocumeto: 79.000.123\nDr: Soto',
  'PACIENTE: SOFIA NUÑEZ\nID: 1023000999\nFN: 12/31/2009\nEDAD: 16\nDRA: PAEZ\nMOTIVO: periapical 36',
  'PACIENTE: PEDRO PABLO LEON\nPACIENTE: PEDRO PABLO LEON\nCC 80111222\nEDAD: 45 AÑOS\nDR: RAMIREZ\nMOTIVO: ATM bilateral',
  'PACIENTE: TOMAS ROJAS\nCC: 94000111\nFN: 10/10/1980\nDR: ARCE\nMOTIVO: panoramica\nCIUDAD: palmira',
  'PACIENTE: LAURA MEJIA SOTO\nEDAD: 33 AÑOS  \nID: 1107000123\nFN: 20/04/1993\nDR. VÍCTOR RUEDA\n' +
  'MOTIVO Tomografía zona de 14 y 25, evaluar estado óseo y medidas para implante en zona de 14-25',
  'GLORIA MENDEZ BRAVO\n29700000\n13/10/62\nCLINICA DENTAL EJEMPLO \n' +
  'Valorar estado óseo a nivel de maxilar superior, realizar medidas para posible implante\n' +
  'Evaluar estado dental en general, descartar fracturas, analizar conductos',
  'ANDRES FELIPE MORA LUNA \n1084000000\n25/02/2005\nORALEJEMPLO \n' +
  'MOTIVO: Valorar estado dental y radicular generalizado por tratamiento de ortodoncia\n...',
  'VALENTINA CRUZ PARRA \nTI 1112000000\nFN 23/01/2012\nDENTALKIDS \nMOTIVO: Verificar estado de diente incluido 33-34',
  'NOMBRE: DIANA PAOLA ROJAS \nID : 1.114.000.222\nEDAD: 31 AÑOS \nFN:  02/10/1994\nDR:   RENE PRUEBA \n\n' +
  'MOTIVO:   Valorar estado  apical de dientes 11-21-22   -evaluar estado óseo , Descartar  quistes, \n\n\n' +
  'ANY ....\nCLAVE: Xyz...',
  'JAMES PAUL WALKER\nCC 679000001\nFN 26/06/53\nDRA NICOLE PRUEBA \nMOTIVO:  Valorar estado óseo en zona edentula',
  'clave Xyz....',
  'PACIENTE: ELENA GIL\nTI: 1099000555\nFN: 1/2/2012\nDR: ARCE',
];

function testParser() {
  SAMPLE_EMAILS_.forEach((text, i) => {
    const r = extractPatients(text, new Date(), 'Remitente de prueba', 'Cali');
    r.patients.forEach(p => Logger.log('Correo ' + (i + 1) + ': ' + [
      p.documentType, p.document, p.name, p.age,
      p.birthDate instanceof Date ? formatDate(p.birthDate) : p.birthDate,
      p.study, p.doctor, p.observation, p.city].join(' | ')));
  });
}
