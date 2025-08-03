import json
from opencc import OpenCC

# Initialize a converter
cc = OpenCC('s2t')

def convert_dict(data):
    for key, value in data.items():
        if isinstance(value, dict):
            # If the value is a nested dictionary, convert it recursively
            convert_dict(value)
        else:
            # If the value is a string, convert it
            data[key] = cc.convert(value)

def convert_file(input_file, output_file):
    # Load data from the input file
    with open(input_file, 'r', encoding='utf-8') as f:
        data = json.load(f)

    # Convert the data
    convert_dict(data)

    # Save the converted data to the output file
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False)

# Use the function
convert_file('../webapp/src/i18n/zh-CN/index.json', '../webapp/src/i18n/zh-TW/index.json')
