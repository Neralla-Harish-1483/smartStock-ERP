import json
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session
from typing import Optional, List

from app.env import get_db
from app.models.products.products import (CreateProductResponse,UpdateProductResponse,DeleteProductResponse)
from app.services.products_service import (get_all_products,generate_unique_product_code,get_all_categories,get_all_sub_category
,create_product,update_product,delete_product)
from app.services.product_image_storage import save_product_image

router = APIRouter()

async def save_product_images(images: List[UploadFile]) -> List[str]:
    return [await save_product_image(image) for image in images]


def decode_product_payload(payload: str, schema):
    try:
        values = json.loads(payload)
        return schema.parse_obj(values)
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=400, detail="Invalid product data.") from exc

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
async def createproduct(
    product_data: str = Form(...),
    images: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
):
    request = decode_product_payload(product_data, CreateProductResponse)
    request.product_images = (request.product_images or []) + await save_product_images(images)
    return create_product(request,db)
@router.put("/updateproduct")
async def updateproduct(
    product_data: str = Form(...),
    images: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
):
    request = decode_product_payload(product_data, UpdateProductResponse)
    request.product_images = (request.product_images or []) + await save_product_images(images)
    return update_product(request,db)
@router.put("/deleteproduct")
def deleteproduct(request: DeleteProductResponse, db:Session = Depends(get_db)):
    return delete_product(request,db)
