
export function* loop<T>(collection: Iterable<T>) {
    let isEmpty = true;
    while (true) {
        for (const x of collection) {
            isEmpty = false;
            yield x;
        }

        if (isEmpty) {
            throw new Error('Collection is empty');
        }
    }
}
