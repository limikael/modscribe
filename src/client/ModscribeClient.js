import WebSocketJsonRpcClient from "../utils/WebSocketJsonRpcClient.js";
import ModscribeClientSubscription, {getSubscriptionKey} from "./ModscribeClientSubscription.js";

export default class ModscribeClient extends EventTarget {
	constructor(url) {
		super();
		this.url=url;
		this.subscriptions={};
	}

	open() {
		if (this.rpc)
			return;

		this.rpc=new WebSocketJsonRpcClient(this.url);
		this.rpc.addEventListener("open",this.handleOpen)
		this.rpc.addEventListener("watchChange",this.handleWatchChange);
	}

	handleWatchChange=ev=>{
		try {
			for (let subscription of Object.values(this.subscriptions)) {
				if (ev.detail.watchId==subscription.watchId) {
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
					if (!subscription.watchId) {
						subscription.watchId=await this.rpc.createWatch({
							host: subscription.host,
							port: subscription.port,
							deviceId: subscription.deviceId,
							address: subscription.address,
						});

						let currentValue=await this.rpc.modbusRead({
							host: subscription.host,
							port: subscription.port,
							deviceId: subscription.deviceId,
							address: subscription.address,
						});

						subscription.notifyExternalChange(currentValue);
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