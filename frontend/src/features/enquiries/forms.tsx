import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";
import { Link } from "react-router";
import type { z } from "zod";
import { ErrorState } from "../../components/common/common";
import { Button } from "../../components/ui/button";
import { CheckField, Field } from "../../components/ui/fields";
import { services } from "../../services";
import type { Product, Receipt } from "../../types/domain";
import {
  businessTypes,
  contactSchema,
  frequencies,
  units,
  wholesaleSchema,
} from "./schemas";

export function SimulationNotice() {
  return (
    <p className="notice">
      <strong>Preview form.</strong> Submissions are simulated and are not sent
      to the business.
    </p>
  );
}

function Confirmation({
  receipt,
  reset,
}: {
  receipt: Receipt;
  reset: () => void;
}) {
  return (
    <div className="notice success" role="status">
      <CheckCircle2 aria-hidden="true" size={24} />
      <div>
        <h3>Simulation complete</h3>
        <p>
          Reference <strong>{receipt.id}</strong>. Your message was not sent.
        </p>
        <Button variant="outline" onClick={reset}>
          Start another enquiry
        </Button>
      </div>
    </div>
  );
}

const privacyLabel = (
  <>
    I acknowledge the <Link to="/privacy">draft privacy notice</Link>.
  </>
);
const defaultRequirement = {
  product: "",
  quantity: 0,
  unit: "kg",
  frequency: "To discuss",
} as const;

export function WholesaleForm({
  products,
  selected,
}: {
  products: Product[];
  selected: string;
}) {
  const client = useQueryClient();
  const form = useForm<z.infer<typeof wholesaleSchema>>({
    resolver: zodResolver(wholesaleSchema),
    defaultValues: {
      name: "",
      company: "",
      email: "",
      phone: "",
      city: "",
      state: "",
      notes: "",
      privacy: false,
      requirements: [
        { product: selected, unit: "kg", frequency: "To discuss" },
      ],
    },
  });
  const { fields, append, remove } = useFieldArray({
    name: "requirements",
    control: form.control,
  });
  const mutation = useMutation({
    mutationFn: services.enquiries.submit,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["history"] });
      void client.invalidateQueries({ queryKey: ["admin", "enquiries"] });
    },
  });
  const {
    register,
    formState: { errors },
  } = form;
  if (mutation.data)
    return (
      <Confirmation
        receipt={mutation.data}
        reset={() => {
          form.reset();
          mutation.reset();
        }}
      />
    );
  return (
    <form
      className="form-stack"
      noValidate
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
    >
      <div className="form-grid">
        <Field label="Contact name" error={errors.name?.message}>
          <input autoComplete="name" required {...register("name")} />
        </Field>
        <Field label="Business name" error={errors.company?.message}>
          <input
            autoComplete="organization"
            required
            {...register("company")}
          />
        </Field>
        <Field label="Business type" error={errors.businessType?.message}>
          <select required defaultValue="" {...register("businessType")}>
            <option value="">Select business type</option>
            {businessTypes.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <input
            type="email"
            autoComplete="email"
            required
            {...register("email")}
          />
        </Field>
        <Field label="Phone number" error={errors.phone?.message}>
          <input
            type="tel"
            autoComplete="tel"
            required
            {...register("phone")}
          />
        </Field>
        <Field label="City" error={errors.city?.message}>
          <input autoComplete="address-level2" required {...register("city")} />
        </Field>
        <Field label="State" error={errors.state?.message}>
          <input
            autoComplete="address-level1"
            required
            {...register("state")}
          />
        </Field>
      </div>
      {fields.map((row, i) => {
        const rowErrors = errors.requirements?.[i];
        return (
          <fieldset className="requirement" key={row.id}>
            <legend>Product requirement {i + 1}</legend>
            <div className="form-grid">
              <Field label="Product" error={rowErrors?.product?.message}>
                <select required {...register(`requirements.${i}.product`)}>
                  <option value="">Choose a product</option>
                  {products.map((item) => (
                    <option key={item.slug} value={item.name}>
                      {item.name}
                      {item.availability === "Planned" ? " (planned)" : ""}
                    </option>
                  ))}
                  <option value="Other / to discuss">Other / to discuss</option>
                </select>
              </Field>
              <Field
                label="Required quantity"
                error={rowErrors?.quantity?.message}
              >
                <input
                  required
                  type="number"
                  min="0.01"
                  step="any"
                  {...register(`requirements.${i}.quantity`, {
                    valueAsNumber: true,
                  })}
                />
              </Field>
              <Field label="Unit" error={rowErrors?.unit?.message}>
                <select {...register(`requirements.${i}.unit`)}>
                  {units.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </Field>
              <Field
                label="Order frequency"
                error={rowErrors?.frequency?.message}
              >
                <select {...register(`requirements.${i}.frequency`)}>
                  {frequencies.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </Field>
            </div>
            {fields.length > 1 && (
              <Button
                variant="quiet"
                onClick={() => remove(i)}
                aria-label={"Remove product requirement " + (i + 1)}
              >
                <Trash2 size={16} aria-hidden="true" /> Remove
              </Button>
            )}
          </fieldset>
        );
      })}
      {fields.length < 10 && (
        <Button
          className="self-start"
          variant="outline"
          onClick={() => append(defaultRequirement)}
        >
          <Plus size={17} aria-hidden="true" /> Add another product
        </Button>
      )}
      <Field
        label="Additional requirements (optional)"
        error={errors.notes?.message}
      >
        <textarea rows={4} {...register("notes")} />
      </Field>
      <CheckField label={privacyLabel} error={errors.privacy?.message}>
        <input type="checkbox" required {...register("privacy")} />
      </CheckField>
      {mutation.isError && <ErrorState error={mutation.error} />}
      <Button
        type="submit"
        className="self-start"
        disabled={mutation.isPending}
      >
        {mutation.isPending
          ? "Simulating submission…"
          : "Submit preview enquiry"}{" "}
        <ArrowRight size={17} aria-hidden="true" />
      </Button>
    </form>
  );
}

export function ContactForm() {
  const form = useForm<z.infer<typeof contactSchema>>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      message: "",
      privacy: false,
    },
  });
  const {
    register,
    formState: { errors },
  } = form;
  const mutation = useMutation({ mutationFn: services.enquiries.contact });
  if (mutation.data)
    return (
      <Confirmation
        receipt={mutation.data}
        reset={() => {
          form.reset();
          mutation.reset();
        }}
      />
    );
  return (
    <form
      className="form-stack"
      noValidate
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
    >
      <Field label="Name" error={errors.name?.message}>
        <input required autoComplete="name" {...register("name")} />
      </Field>
      <Field label="Email" error={errors.email?.message}>
        <input
          required
          autoComplete="email"
          type="email"
          {...register("email")}
        />
      </Field>
      <Field label="Phone (optional)" error={errors.phone?.message}>
        <input autoComplete="tel" type="tel" {...register("phone")} />
      </Field>
      <Field label="Message" error={errors.message?.message}>
        <textarea required rows={5} {...register("message")} />
      </Field>
      <CheckField label={privacyLabel} error={errors.privacy?.message}>
        <input required type="checkbox" {...register("privacy")} />
      </CheckField>
      {mutation.isError && <ErrorState error={mutation.error} />}
      <Button
        className="self-start"
        type="submit"
        disabled={mutation.isPending}
      >
        {mutation.isPending
          ? "Simulating submission…"
          : "Submit preview message"}{" "}
        <ArrowRight size={17} aria-hidden="true" />
      </Button>
    </form>
  );
}
