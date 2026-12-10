# Patient Registration Automator

[Leer en español](#español)

Google Apps Script automation that reads radiologists' emails in Gmail, extracts each patient's data and logs it into Google Sheets. Built for a small radiology business and used in production every day.

## The problem
A client wanted to automate a slow, repetitive task: copying the patient data from every radiologist's email into a spreadsheet by hand. Once I started building it, the real challenge appeared. Each email came in a different format: fields in any order, typos ("pasiente", "motibo"), dates like `02-02.1990`, `2/2/90` or `02/02/1990`, missing data and repeated emails. The automation had to understand all of them and still produce clean, consistent rows.

## What it does
- Reads only emails from configured radiologists and ignores the rest.
- Extracts name, document, age, birth date, study, doctor and notes, even with typos or unordered fields.
- Normalizes dates in many formats and calculates age from the birth date.
- Infers the document type (CC or TI) from the patient's age.
- Skips duplicates and flags doubtful records for review.
- Writes each patient into the correct monthly sheet without breaking the template or the totals.
- Leaves the extra unlabeled columns empty, because the professional fills them in by hand after the study (for example, extra details or prices).
- Runs automatically every 10 minutes.

**Impact:** the client no longer copies patient data by hand. That saves many minutes every day, which adds up to a large amount of time over the year, and removes typing errors.

## Example
**Email received:**
```
motivo: rx panoramica
fecha naciemiento: 3-5.90
pasiente: jose luis vera
Documeto: 79.000.123
Dr: Soto
```
**Row written:**
| Fecha | Tipo doc. | Documento | Nombre | Edad | Fecha nac. | Estudio | Doctor |
|---|---|---|---|---|---|---|---|
| 09/12/2026 | CC | 79000123 | JOSE LUIS VERA | 36 años | 03/05/1990 | rx panoramica | SOTO |

## How it works
```mermaid
flowchart LR
    A[Gmail inbox] -->|only configured radiologists| B[Main.gs]
    B --> C[Parser.gs +<br>Dates.gs]
    C -->|clean patient rows| D[Sheets.gs]
    D --> E[(Google Sheets<br>one tab per month)]
    B --> F[(Log sheet)]
    B -->|on error| G[Email alert]
```

## Tech
Google Apps Script (JavaScript), Gmail, Google Sheets.

## Files
| File | Purpose |
|---|---|
| `Config.gs` | Radiologists, spreadsheet IDs and settings |
| `Main.gs` | Reads new emails and processes them |
| `Parser.gs` | Extracts patient data from the email text |
| `Dates.gs` | Parses dates in multiple formats |
| `Sheets.gs` | Writes patients into the monthly sheet |
| `Setup.gs` | Installs the automatic trigger |
| `Tests.gs` | Tests with sample emails |

## Setup
1. Make a copy of the [spreadsheet template](https://docs.google.com/spreadsheets/d/1vbgfljtH6HguSnMPTNOPWcUHnY-0ODjp9SztdzdsBA0/copy).
2. Create a Google Apps Script project and copy these files.
3. Fill in `Config.gs` with the radiologists' emails and your spreadsheet ID for each year.
4. Run `install()` once and accept the permissions.

All data in this repository is fictional.

---

## Español

Automatización en Google Apps Script que lee los correos de los radiólogos en Gmail, extrae los datos de cada paciente y los registra en Google Sheets. Hecha para una microempresa de radiología, que la usa todos los días.

**El problema:** un cliente quería automatizar una tarea lenta y repetitiva: pasar a mano a una hoja de cálculo los datos de cada paciente que llegaban por correo. Al construirlo apareció el verdadero reto: cada correo venía en un formato distinto, con campos desordenados, errores de ortografía, fechas en varios formatos, datos faltantes y correos repetidos. El programa tenía que entenderlos todos y dejar filas limpias y consistentes.

**Qué hace:** lee solo los correos de los radiólogos configurados, extrae y corrige los datos, calcula la edad, deduce si es CC o TI, evita duplicados, marca los casos dudosos y escribe cada paciente en la hoja del mes correspondiente, cada 10 minutos. Las columnas sin título se dejan vacías a propósito, porque el profesional las llena después con información adicional.

**Impacto:** el cliente ya no copia a mano los datos de los pacientes. Eso le ahorra muchos minutos cada día, que suman una gran cantidad de tiempo a lo largo del año, y elimina los errores de digitación.

**Instalación:**
1. Haz una copia de la [plantilla](https://docs.google.com/spreadsheets/d/1vbgfljtH6HguSnMPTNOPWcUHnY-0ODjp9SztdzdsBA0/copy).
2. Copia los archivos en un proyecto de Apps Script.
3. Completa `Config.gs` con los correos y el ID de tu hoja.
4. Ejecuta `install()` una vez.

Todos los datos del repositorio son ficticios.
