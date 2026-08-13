import { Injectable } from "@angular/core";
import { ApiService } from "../api.service";

@Injectable({
    providedIn: 'root'
})

export class ProductService{
    constructor(private api: ApiService){}

    getProducts(){
        return this.api.get("/getproducts")
    }
    getUniqueProductCode(){
        return this.api.get("/uniqueproductcode")
    }
    getCategories(){
        return this.api.get("/getcategories")
    }
    getSubCategories(product_id: number){
        return this.api.get(`/getsubcat/${product_id}`)
    }
    createProduct(payload: any){
        return this.api.post("/createproduct",payload)
    }
    updateProduct(payload: any){
        return this.api.put("/updateproduct",payload)
    }
    deleteProduct(payload: any){
        return this.api.put(`/deleteproduct`,payload)
    }

    getWarehouseProducts(warehouse_id:number){
        return this.api.get("/getwarehouseproducts")
    }
    getAvailableProducts(){
        return this.api.get("/getavailableproducts")
    }
    addProductsToWarehouse(payload:any){
        return this.api.post("/addproductstowh",payload)
    }
    deactivateWarehouseProducts(payload:any){
        return this.api.post("/deactivatewhp",payload)
    }
    toggleWarehouseProductStatus(payload:any){
        return this.api.post("/togglewps",payload)
    }
    

}