import {ResolvablePromise, awaitEvent} from "./js-util.js";

export default class WebSocketJsonRpcClient extends EventTarget {
    constructor(url) {
        super();

        this.callPromises={};
        this.nextId=1;
        this.ws=new WebSocket(url);
        this.ws.onopen=ev=>this.dispatchEvent(new Event("open"));
        this.ws.onerror=ev=>this.dispatchEvent(new Event("error"));
        this.ws.onmessage=ev=>{
            let data=JSON.parse(ev.data);
            //console.log(data);

            if (data.id) {
                let p=this.callPromises[data.id];
                delete this.callPromises[data.id];

                if (data.error)
                    p.reject(new Error(data.error));

                else
                    p.resolve(data.result);
            }

            else {
                let ev=new CustomEvent(data.params.type,{detail: data.params.detail});
                this.dispatchEvent(ev);
            }
        }

        return new Proxy(this, {
            get: (target, property, receiver) => {
                // Preserve actual class methods and properties
                if (property in target) {
                    let value=Reflect.get(target, property, target);

                    return typeof value === "function"
                        ? value.bind(target)
                        : value;
                }

                //if (property in target)
                //    return Reflect.get(target, property, receiver)

                // Avoid being treated as a Promise
                if (["then","on","off"].includes(property))
                    return undefined;

                // Intercept unknown methods
                return (...args) => this.call(property, ...args)
            }
        });
    }

    async call(method, ...args) {
        let id=this.nextId++;

        this.callPromises[id]=new ResolvablePromise();
        this.ws.send(JSON.stringify({
            method,
            params: args,
            id,
        }));

        return await this.callPromises[id];
    }

    close() {
        //console.log("closing");
        this.ws.close();
        this.ws=undefined;
    }

    isOpen() {
        if (!this.ws)
            return false;

        return (this.ws.readyState==WebSocket.OPEN);
    }
}

export async function connectWebSocketJsonRpcClient(url) {
    let client=new WebSocketJsonRpcClient(url);
    await awaitEvent(client,"open");

    return client;
}