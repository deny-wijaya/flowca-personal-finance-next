import { ValidationError } from "@/shared/domain/errors";
import type { Page, PageRequest } from "@/shared/domain/pagination";
import type { HttpClient } from "@/shared/infrastructure/http/http-client";
import { HttpError } from "@/shared/infrastructure/http/http-error";
import type { Category, NewCategory } from "../domain/category";
import type { CategoryRepository } from "../domain/category-repository";
import type { CategoryType } from "../domain/category";
import { categoryDtoSchema, toCategory } from "./category-dto";

/** Kategori dari backend: GET, POST, PATCH, dan DELETE /categories. */
export class HttpCategoryRepository implements CategoryRepository {
  constructor(private readonly http: HttpClient) {}

  async list(filter: { type?: CategoryType }, page: PageRequest): Promise<Page<Category>> {
    const result = await this.http.requestPage("/categories", {
      query: { type: filter.type, limit: page.limit, cursor: page.cursor },
      schema: categoryDtoSchema,
    });
    return { items: result.items.map(toCategory), nextCursor: result.nextCursor };
  }

  create(input: NewCategory): Promise<Category> {
    return this.save("POST", "/categories", input);
  }

  rename(id: string, name: string): Promise<Category> {
    return this.save("PATCH", `/categories/${encodeURIComponent(id)}`, { name });
  }

  async delete(id: string): Promise<void> {
    try {
      await this.http.requestNoContent(`/categories/${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch (error) {
      // 409 CATEGORY_IN_USE dan 400 kategori bawaan: pesannya ditampilkan di kotak konfirmasi hapus.
      if (error instanceof HttpError && (error.status === 409 || error.status === 400)) throw new ValidationError(error.message);
      throw error;
    }
  }

  private async save(method: "POST" | "PATCH", path: string, body: NewCategory | { name: string }): Promise<Category> {
    try {
      const dto = await this.http.request(path, { method, body, schema: categoryDtoSchema });
      return toCategory(dto);
    } catch (error) {
      // 409 CATEGORY_ALREADY_EXISTS dan 400 nama tidak valid ditampilkan di bawah kotak isian nama.
      if (error instanceof HttpError && (error.status === 409 || error.status === 400)) throw new ValidationError(error.message, "name");
      throw error;
    }
  }
}
