function randomChoice<T>(arr: T[], p: number[]): T {
    const randomNum = Math.random();
    let s = 0;
    const lastIndex = p.length - 1;
    for (let i = 0; i < lastIndex; ++i) {
        s += p[i];
        if (randomNum < s) {
            return arr[i];
        }
    }

    return arr[lastIndex];
}

function softmax(arr: number[], temperature = 1.0): number[] {
    if (temperature === 0) {
        return arr.map((val) => (val === Math.max(...arr) ? 1 : 0));
    }

    const scaledArr = arr.map((val) => val / temperature);
    const max = Math.max(...scaledArr);
    const expArr = scaledArr.map((val) => Math.exp(val - max));
    const sum = expArr.reduce((acc, val) => acc + val, 0);
    return expArr.map((val) => val / sum);
}

function cosineSimilarity(vecA: number[], vecB: number[]) {
    const dotProduct = vecA.reduce((sum, a, idx) => sum + a * vecB[idx], 0);
    const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    return dotProduct / (magnitudeA * magnitudeB);
}

export { randomChoice, softmax, cosineSimilarity };
