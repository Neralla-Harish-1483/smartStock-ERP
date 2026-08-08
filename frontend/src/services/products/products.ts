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
        return this.api.get(`/getsubcat${product_id}`)
    }
    createProduct(payload: any){
        return this.api.post("/createproduct",payload)
    }
    updateProduct(payload: any){
        return this.api.put("/updateproduct",payload)
    }
    deleteProduct(payload: number){
        return this.api.put(`/deleteproduct`,{payload})
    }
}