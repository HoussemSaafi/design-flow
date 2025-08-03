import * as fs from 'fs';
import * as path from 'path';
import * as OpenCC from 'opencc-js';

// Initialize a converter
const cc = OpenCC.Converter({ from: 'cn', to: 'hk' });

const i18nFolder = process.argv[2];

function convertDict(data: any) {
  for (const key in data) {
    if (typeof data[key] === 'object') {
      // If the value is a nested dictionary, convert it recursively
      convertDict(data[key]);
    } else {
      // If the value is a string, convert it
      data[key] = cc(data[key]);
    }
  }
}

function convertFile(inputFile: string, outputFile: string) {
  // Load data from the input file
  const data = JSON.parse(fs.readFileSync(inputFile, 'utf-8'));

  // Convert the data
  convertDict(data);

  // Save the converted data to the output file
  fs.writeFileSync(outputFile, JSON.stringify(data, null, 2));
}

// Use the function
convertFile(path.resolve(i18nFolder, './zh-CN/index.json'), path.resolve(i18nFolder, './zh-TW/index.json'));
