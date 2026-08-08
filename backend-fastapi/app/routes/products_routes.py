from fastapi import APIRouter,Depends,Query
from sqlalchemy.orm import Session
from typing import Optional

from app.env import get_db
from app.models.products.products import (CreateProductResponse,UpdateProductResponse,DeleteProductResponse)
from app.services.products_service import (get_all_products,generate_unique_product_code,get_all_categories,get_all_sub_category
,create_product,update_product,delete_product)

router = APIRouter()

@router.get("/getproducts")
def getproducts(db:Session = Depends(get_db)):
    return get_all_products(db)
@router.get("/uniqueproductcode")
def getuniqueproductcode(db: Session = Depends(get_db)):
    return generate_unique_product_code(db)
@router.get("/getcategories")
def getallcategories(db: Session = Depends(get_db)):
    return get_all_categories(db)
@router.get("/getsubcat/{category_id}")
def get_sub_category(category_id: int,db:Session = Depends(get_db)):
    return get_all_sub_category(category_id,db)
@router.post("/createproduct")
def createproduct(request: CreateProductResponse,db: Session = Depends(get_db)):
    return create_product(request,db)
@router.put("/updateproduct")
def updateproduct(request: UpdateProductResponse, db: Session = Depends(get_db)):
    return update_product(request,db)
@router.put("/deleteproduct")
def deleteproduct(request: DeleteProductResponse, db:Session = Depends(get_db)):
    return delete_product(request,db)