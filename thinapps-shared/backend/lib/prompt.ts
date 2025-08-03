import _ from 'lodash';

function unMarshal(x: any) {
    if (typeof x === 'object') {
        return JSON.stringify(x);
    }

    return `${x}`;
}

function strConcat(strings: (string | any)[]) {
    return strings.map((x) => {
        if (x === undefined) {
            return '';
        }

        return `${x}`;
    }).join('');
}

export function BracketsSection(name: string) {

    const prefix = `<!--start-${name}-->\n`;
    const suffix = `\n<!--end-${name}-->`;

    return function formatBracketsSection(strings: TemplateStringsArray, ...etc: any[]) {
        const chunks: string[] = _.zip(strings, etc.map(unMarshal)).map(strConcat);

        chunks.push(suffix);
        chunks.unshift(prefix);

        return chunks.join('');
    };
}


export function TripleHashSection(name: string) {

    const prefix = `### Start ${name}\n`;
    const suffix = `\n### End ${name}\n`;

    return function formatTripleHashSection(strings: TemplateStringsArray, ...etc: any[]) {
        const chunks: string[] = _.zip(strings, etc.map(unMarshal)).map(strConcat);

        chunks.push(suffix);
        chunks.unshift(prefix);

        return chunks.join('');
    };
}

export function QuadHashSection(name: string) {

    const prefix = `#### Start ${name}\n`;
    const suffix = `\n#### End ${name}\n`;

    return function formatTripleHashSection(strings: TemplateStringsArray, ...etc: any[]) {
        const chunks: string[] = _.zip(strings, etc.map(unMarshal)).map(strConcat);

        chunks.push(suffix);
        chunks.unshift(prefix);

        return chunks.join('');
    };
}

export function QuadHashSection2(name: string) {

    const prefix = `#### ${name[0].toUpperCase()}${name.substring(1)}\n`;
    const suffix = `\n`;

    return function formatTripleHashSection(strings: TemplateStringsArray, ...etc: any[]) {
        const chunks: string[] = _.zip(strings, etc.map(unMarshal)).map(strConcat);

        chunks.push(suffix);
        chunks.unshift(prefix);

        return chunks.join('');
    };
}


export function TripleBacktickSection(name: string) {

    const prefix = `\`\`\`${name}\n`;
    const suffix = `\`\`\`\n`;

    return function formatTripleBacktickSection(strings: TemplateStringsArray, ...etc: any[]) {
        const chunks: string[] = _.zip(strings, etc.map(unMarshal)).map(strConcat);

        chunks.push(suffix);
        chunks.unshift(prefix);

        return chunks.join('');
    };
}

export function renderExamples(...examples: any[]) {
    const chunks: string[] = [];


    for (const [i, example] of examples.entries()) {
        if (_.isPlainObject(example)) {
            for (const [k, v] of Object.entries(example)) {
                if (v === undefined || v === '') {
                    continue;
                }
                chunks.push(BracketsSection(`example${i + 1}-${k}`)`${v}`);
            }
            continue;
        }
        chunks.push(BracketsSection(`example${i + 1}`)`${example}`);
    }

    return BracketsSection('examples')`${chunks.join('\n')}`;
}

export function renderNamedList(name: string, examples: any[], renderer = BracketsSection) {
    const chunks: string[] = [];


    for (const [i, example] of examples.entries()) {
        chunks.push(renderer(`${name}-${i + 1}`)`${example}`);
    }

    return renderer(name)`${chunks.join('\n')}`;
}

export function renderNamedList2(name: string, examples: any[], renderer = BracketsSection) {
    const chunks: string[] = [];

    for (const [i, example] of examples.entries()) {
        if (_.isPlainObject(example)) {
            for (const [k, v] of Object.entries(example)) {
                if (v === undefined || v === '') {
                    continue;
                }
                chunks.push(renderer(`${name}-${i + 1}-${k}`)`${v}`);
            }
            continue;
        }
        chunks.push(renderer(`${name}-${i + 1}`)`${example}`);
    }

    return renderer(name)`${chunks.join('\n')}`;
}

export function renderObjectList(name: string, examples: any[], renderer = BracketsSection) {
    const chunks: string[] = [];

    for (const example of examples) {
        if (_.isPlainObject(example)) {
            for (const [k, v] of Object.entries(example)) {
                if (v === undefined || v === '') {
                    continue;
                }
                chunks.push(renderer(`${k}`)`${v}`);
            }
            continue;
        }
    }

    return renderer(name)`${chunks.join('\n')}`;
}

export function renderItem(name: string, object: any, renderer = BracketsSection) {
    return renderer(`${name}`)`${object}`;
}

export function renderTaskBriefing(entries: { [k: string]: any; }) {
    const chunks: string[] = [
        `----\nTask Briefing\n----`,
    ];


    for (const [k, v] of Object.entries(entries)) {
        chunks.push(`${k}: ${unMarshal(v)}`);
    }

    chunks.push(`----`);

    return chunks.join('\n');
}
