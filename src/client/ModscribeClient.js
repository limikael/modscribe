import WebSocketJsonRpcClient from "../utils/WebSocketJsonRpcClient.js";
import ModscribeClientSubscription, {getSubscriptionKey} from "./ModscribeClientSubscription.js";

export default class ModscribeClient extends EventTarget {
	constructor(url, {pollInterval}={}) {
		super();
		this.url=url;
		this.subscriptions={};
		this.pollInterval=pollInterval;
		if (!this.pollInterval)
			this.pollInterval=1000;
	}

	open() {
		if (this.rpc)
			return;

		this.rpc=new WebSocketJsonRpcClient(this.url);
		this.rpc.addEventListener("open",this.handleOpen)
		this.rpc.addEventListener("registerChange",this.handleRegisterChange);
	}

	handleRegisterChange=ev=>{
		//console.log("reg change... ",ev.detail);
		try {
			for (let subscription of Object.values(this.subscriptions)) {
				if (ev.detail.registerId==subscription.registerId) {
					subscription.notifyExternalChange(ev.detail.value);
				}
			}

		}

		catch (e) {
			console.log(e);
		}
	}

	handleOpen=ev=>{
		this.dispatchEvent(new Event("open"));
		this.maintenance();
	}

	close() {
		if (this.rpc) {
			this.rpc.close();
			this.rpc=undefined;
		}
	}

	getSubscription(options) {
		let key=getSubscriptionKey(options);
		if (!this.subscriptions[key]) {
			let subscription=new ModscribeClientSubscription(options);
			subscription.client=this;
			this.subscriptions[key]=subscription;
			this.maintenance();
		}

		return this.subscriptions[key];
	}

	isOpen() {
		return (this.rpc && this.rpc.isOpen())
	}

	async maintenance() {
		try {
			if (this.maintenanceRunning) {
				this.maintenanceAgain=true;
				return;
			}

			this.maintenanceRunning=true;
			this.maintenanceAgain=false;

			if (this.isOpen()) {
				for (let subscription of Object.values(this.subscriptions)) {
					if (!subscription.registerId) {
						let regInfo=await this.rpc.registerOpen({
							host: subscription.host,
							port: subscription.port,
							deviceId: subscription.deviceId,
							address: subscription.address,
							pollInterval: this.pollInterval
						});

						//console.log(regInfo);

						subscription.registerId=regInfo.registerId;
						subscription.notifyExternalChange(regInfo.value);
						subscription.notifyOpen();
					}
				}
			}
		}

		catch (e) {
			console.log("maintenance failed",e);
		}

		this.maintenanceRunning=false;
		if (this.maintenanceAgain)
			this.maintenance();
	}
}