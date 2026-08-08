import { Injectable } from "@angular/core";
import { ApiService } from "../api.service";
import { Observable } from "rxjs";

@Injectable({
    providedIn: 'root'
})
export class CategoryService {
    constructor(private api: ApiService) {}

    /**
     * Get all categories
     */
    getCategories(): Observable<any> {
        return this.api.get("/categories");
    }

    /**
     * Get a single category by ID
     */
    getCategory(categoryId: number): Observable<any> {
        return this.api.get(`/categories/${categoryId}`);
    }

    /**
     * Create a new category
     */
    createCategory(categoryData: any): Observable<any> {
        return this.api.post("/createcategory", categoryData);
    }

    /**
     * Update an existing category
     */
    updateCategory(categoryId: number, categoryData: any): Observable<any> {
        return this.api.put(`/categories/${categoryId}`, categoryData);
    }

    /**
     * Delete a category
     */
    deleteCategory(categoryId: number): Observable<any> {
        return this.api.delete(`/categories/${categoryId}`);
    }

    /**
     * Get categories with pagination
     */
    getCategoriesPaginated(page: number, limit: number, search?: string): Observable<any> {
        let url = `/categories/paginated?page=${page}&limit=${limit}`;
        if (search) {
            url += `&search=${search}`;
        }
        return this.api.get(url);
    }

    /**
     * Get parent categories (categories with no parent)
     */
    getParentCategories(): Observable<any> {
        return this.api.get("/categories/parents");
    }

    /**
     * Get sub-categories by parent ID
     */
    getSubCategories(parentId: number): Observable<any> {
        return this.api.get(`/categories/${parentId}/subcategories`);
    }

    /**
     * Toggle category status (active/inactive)
     */
    toggleCategoryStatus(categoryId: number): Observable<any> {
        return this.api.patch(`/categories/${categoryId}/toggle-status`, {});
    }

    /**
     * Bulk delete categories
     */
    deleteCategoriesBulk(categoryIds: number[]): Observable<any> {
        return this.api.post("/categories/bulk-delete", { category_ids: categoryIds });
    }

    /**
     * Update category display order
     */
    updateCategoryOrder(categoryId: number, displayOrder: number): Observable<any> {
        return this.api.patch(`/categories/${categoryId}/order`, { display_order: displayOrder });
    }

    /**
     * Get category statistics
     */
    getCategoryStats(): Observable<any> {
        return this.api.get("/categories/stats");
    }

    /**
     * Get categories by type
     */
    getCategoriesByType(type: string): Observable<any> {
        return this.api.get(`/categories/type/${type}`);
    }

    /**
     * Get active categories (for dropdowns)
     */
    getActiveCategories(): Observable<any> {
        return this.api.get("/categories/active");
    }

    /**
     * Search categories
     */
    searchCategories(query: string): Observable<any> {
        return this.api.get(`/categories/search?q=${encodeURIComponent(query)}`);
    }

    /**
     * Export categories (CSV/Excel)
     */
    exportCategories(format: string = 'csv'): Observable<any> {
        return this.api.get(`/categories/export?format=${format}`);
    }

    getCategoryTypes(){
        return this.api.get("/category-types")
    }
    getUnits(){
        return this.api.get("/units")
    }
    getGstRates(){
        return this.api.get("/gst-rates")
    }
    getTags(){
        return this.api.get("/tags")
    }
}