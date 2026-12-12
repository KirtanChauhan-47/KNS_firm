import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Empty, ErrorState, Loading } from "../../components/common/common";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { CheckField, Field } from "../../components/ui/fields";
import { availabilityOptions, categories, config } from "../../config/site";
import { Pagination } from "../../components/ui/pagination";
import { keys } from "../../lib/query";
import { services } from "../../services";
import type { Category, Product } from "../../types/domain";

const imagePattern = /^(?:\/images\/[a-zA-Z0-9_.-]+|https:\/\/[^\s]+)$/;
const editSchema = z
  .object({
    name: z.string().trim().min(2, "Enter a product name.").max(120),
    category: z.enum(categories),
    description: z
      .string()
      .trim()
      .min(10, "Enter at least 10 characters.")
      .max(1000),
    availability: z.enum(availabilityOptions),
    image: z
      .string()
      .trim()
      .refine(
        (value) => !value || imagePattern.test(value),
        "Use an HTTPS URL or a local /images/ file.",
      ),
    imageAlt: z.string().trim().max(180),
    imageCaption: z.string().trim().max(180),
    packaging: z.string().trim().max(180),
    specification: z.string().trim().max(180),
    applications: z.string().trim().max(300),
    active: z.boolean(),
  })
  .refine((record) => !record.image || !!record.imageAlt, {
    path: ["imageAlt"],
    message: "Describe the image for screen readers.",
  });

function ProductEditor({ item, close }: { item?: Product; close: () => void }) {
  const client = useQueryClient();
  const form = useForm<z.infer<typeof editSchema>>({
    resolver: zodResolver(editSchema),
    defaultValues: item
      ? { ...item, applications: item.applications.join(", ") }
      : {
          name: "",
          category: categories[0],
          description: "",
          availability: availabilityOptions[1],
          image: "",
          imageAlt: "",
          imageCaption: "Illustrative product photography",
          packaging: "",
          specification: "",
          applications: "",
          active: false,
        },
  });
  const image = useWatch({ control: form.control, name: "image" });
  const [brokenImage, setBrokenImage] = useState("");
  const {
    register,
    formState: { errors },
  } = form;
  const mutation = useMutation({
    mutationFn: (record: z.infer<typeof editSchema>) =>
      services.products.save(
        {
          ...record,
          packaging: record.packaging || "Available on request",
          specification: record.specification || "Available on request",
          applications: record.applications
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
        },
        item?.id ?? item?.slug,
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.adminProducts });
      void client.invalidateQueries({ queryKey: keys.products });
      void client.invalidateQueries({ queryKey: ["admin", "analytics"] });
      close();
    },
  });
  return (
    <Dialog title={item ? "Edit product" : "Add product"} onClose={close}>
      <p>
        {config.preview
          ? "Changes apply to this preview session."
          : "Saved changes persist. Only published products appear in the public catalogue."}
      </p>
      <form
        className="form-stack"
        noValidate
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      >
        <div className="form-grid">
          <Field label="Product name" error={errors.name?.message}>
            <input required {...register("name")} />
          </Field>
          <Field label="Category" error={errors.category?.message}>
            <select {...register("category")}>
              {categories.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </Field>
          <Field label="Availability" error={errors.availability?.message}>
            <select {...register("availability")}>
              {availabilityOptions.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </Field>
          <Field label="Packaging" error={errors.packaging?.message}>
            <input {...register("packaging")} />
          </Field>
          <Field label="Specifications" error={errors.specification?.message}>
            <input {...register("specification")} />
          </Field>
          <Field
            label="Potential uses (comma-separated)"
            error={errors.applications?.message}
          >
            <input {...register("applications")} />
          </Field>
        </div>
        <Field label="Description" error={errors.description?.message}>
          <textarea required rows={4} {...register("description")} />
        </Field>
        <Field
          label="Image URL (optional)"
          error={errors.image?.message}
          hint="Use an HTTPS image URL or a local /images/ file."
        >
          <input {...register("image")} />
        </Field>
        {imagePattern.test(image) &&
          (image !== brokenImage ? (
            <img
              className="editor-preview"
              src={image}
              alt="Product image preview"
              referrerPolicy="no-referrer"
              onError={() => setBrokenImage(image)}
            />
          ) : (
            <p className="notice error">Image preview could not be loaded.</p>
          ))}
        <div className="form-grid">
          <Field
            label="Image alternative text"
            error={errors.imageAlt?.message}
          >
            <input {...register("imageAlt")} />
          </Field>
          <Field label="Image caption" error={errors.imageCaption?.message}>
            <input {...register("imageCaption")} />
          </Field>
        </div>
        <CheckField label="Published in public catalogue">
          <input type="checkbox" {...register("active")} />
        </CheckField>
        {mutation.isError && <ErrorState error={mutation.error} />}
        <Button
          className="self-start"
          type="submit"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? "Saving…" : "Save product"}
        </Button>
      </form>
    </Dialog>
  );
}

export default function AdminProducts() {
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState<Category | "">("");
  const [visibility, setVisibility] = useState("");
  const [editor, setEditor] = useState<Product | "new">();
  const query = useQuery({
    queryKey: [...keys.adminProducts, term, category, page, visibility],
    queryFn: () =>
      services.pages.products(
        {
          search: term,
          category,
          page,
          pageSize: 20,
          publication:
            visibility === "active"
              ? "published"
              : visibility === "inactive"
                ? "draft"
                : "",
        },
        true,
      ),
  });
  const records = query.data?.items ?? [];
  return (
    <>
      <div className="admin-title">
        <div>
          <h1>Products</h1>
          <p>Manage catalogue records and publication.</p>
        </div>
        <Button onClick={() => setEditor("new")}>
          <Plus size={18} aria-hidden="true" /> Add product
        </Button>
      </div>
      <section className="dashboard-panel">
        <div className="admin-filter">
          <Field label="Search products">
            <input
              type="search"
              value={term}
              onChange={(event) => {
                setTerm(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label="Category">
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value as Category | "");
                setPage(1);
              }}
            >
              <option value="">All categories</option>
              {categories.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </Field>
          <Field label="Visibility">
            <select
              value={visibility}
              onChange={(event) => {
                setVisibility(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All products</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </Field>
        </div>
        {query.isPending ? (
          <Loading label="Loading catalogue…" />
        ) : query.isError ? (
          <ErrorState error={query.error} retry={() => void query.refetch()} />
        ) : records.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Category</th>
                  <th scope="col">Availability</th>
                  <th scope="col">Visibility</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((item) => (
                  <tr key={item.slug}>
                    <th scope="row">{item.name}</th>
                    <td>{item.category}</td>
                    <td>{item.availability}</td>
                    <td>{item.active ? "Active" : "Inactive"}</td>
                    <td>
                      <Button
                        variant="outline"
                        aria-label={"Edit " + item.name}
                        onClick={() => setEditor(item)}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No products to display">
            Change your filters or add a product.
          </Empty>
        )}
        {query.data && (
          <Pagination
            page={page}
            pageSize={20}
            total={query.data.total}
            onPage={setPage}
          />
        )}
      </section>
      {editor && (
        <ProductEditor
          item={editor === "new" ? undefined : editor}
          close={() => setEditor(undefined)}
        />
      )}
    </>
  );
}
