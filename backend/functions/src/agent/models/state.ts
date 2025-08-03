function getStateDefinition(stateName: string) {
    switch (stateName) {
        case 'success':
            return {
                name: 'success',
                description: 'Defines how much the goal is achieved.',
                range: [0, 100],
            };
        default:
            throw new Error(`Invalid state name: ${stateName}`);
    }
}

export { getStateDefinition };
