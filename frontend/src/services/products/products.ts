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
    createProduct(payload: any, images: File[] = []){
        const form = new FormData();
        form.append('product_data', JSON.stringify(payload));
        images.forEach(image => form.append('images', image, image.name));
        return this.api.post("/createproduct",form)
    }
    updateProduct(payload: any, images: File[] = []){
        const form = new FormData();
        form.append('product_data', JSON.stringify(payload));
        images.forEach(image => form.append('images', image, image.name));
        return this.api.put("/updateproduct",form)
    }
    imageUrl(path: string): string {
        return path.startsWith('http') ? path : `${this.api.api}${path}`;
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
