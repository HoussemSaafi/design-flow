import { AbstractAsyncContext } from 'civkit';

import { singleton, container } from 'tsyringe';

@singleton()
export class AsyncContext extends AbstractAsyncContext {}

const instance = container.resolve(AsyncContext);

export default instance;
