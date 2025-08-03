import lodash from 'lodash';

class Action {
    constructor(
        public time: string,
        public senderId: string,
        public actionName: string,
        public parameters: { [key: string]: string },
        public recipientIds?: string[]
    ) {}

    toObject(): object {
        return {
            time: this.time,
            senderId: this.senderId,
            recipientIds: this.recipientIds || [],
            actionName: this.actionName,
            parameters: this.parameters,
        };
    }

    static toJsonList(actions: Action[]): string {
        if (lodash.isEmpty(actions)) {
            return '';
        }

        return JSON.stringify(
            actions.map((action) => action.toObject()),
            null,
            4
        );
    }

    static toJsonDictList(actions: Action[]): object[] | null {
        if (lodash.isEmpty(actions)) {
            return null;
        }

        return actions.map((action) => action.toObject());
    }

    static fromJsonList(jsonStr: string): Action[] {
        const data = JSON.parse(jsonStr);
        return data.map(
            (action: any) =>
                new Action(action.time, action.sender_id, action.action_name, action.parameters, action.recipient_ids)
        );
    }

    static fromObjectList(anyList: any[]): Action[] {
        return anyList.map(
            (action) =>
                new Action(action.time, action.senderId, action.actionName, action.parameters, action.recipientIds)
        );
    }

    toString(): string {
        const printText = this.getPrintText();
        return `${this.actionName}: ${printText}`;
    }

    getSimplePrintText() {
        const printText = this.getPrintText();
        return `${this.time} - ${this.senderId} ▶ ${this.recipientIds} \t${this.actionName}: \x1b[92m${printText}\x1b[0m`;
    }

    getPrintText(): string {
        let printText = 'needs to be defined';
        if (this.actionName === 'say') {
            printText = this.parameters['text'];
        } else if (this.actionName === 'do') {
            printText = this.parameters['motion'];
        } else if (this.actionName === 'exit') {
            printText = `Reason: ${this.parameters['reason']}, Route: ${this.parameters['exit_route']}, Take Away: ${this.parameters['take_out_of_the_environment']}`;
        }
        return printText;
    }
}

type ActionDefinitionType = {
    name: string;
    description: string;
    parameters: { [paramName: string]: string };
};

function getActionDefinition(actionName: string): ActionDefinitionType {
    switch (actionName) {
        case 'do':
            return {
                name: 'do',
                description: 'motion e.g. positioning, hand gesture, facial expression etc...',
                parameters: {
                    motion: 'motion to do',
                    duration: 'duration of the motion',
                    intensity: 'intensity of the motion',
                },
            };
        case 'say':
            return {
                name: 'say',
                description: 'speech to say',
                parameters: {
                    speaking_style: 'speaking style of the speech',
                    text: 'text to say',
                },
            };
        case 'exit':
            return {
                name: 'exit',
                description: 'Exit the environment.',
                parameters: {
                    reason: 'reason to exit',
                    exit_route: 'the route the agent took to exit the environment',
                    take_out_of_the_environment: 'what the agent takes away from the environment',
                },
            };
        default:
            throw new Error(`Invalid action name: ${actionName}`);
    }
}

export { Action, getActionDefinition, ActionDefinitionType };
