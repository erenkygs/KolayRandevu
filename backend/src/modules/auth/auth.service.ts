import bcrypt from "bcryptjs";
import { FastifyInstance } from "fastify";
import { slugify } from "../../utils/slug";
import { RegisterInput, LoginInput, UpdateMeInput } from "./auth.schema";

const SALT_ROUNDS = 10;

export class AuthService {
  constructor(private readonly app: FastifyInstance) {}

  private get prisma() {
    return this.app.prisma;
  }

  async register(input: RegisterInput) {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw this.app.httpErrors.conflict("Bu e-posta adresi zaten kayıtlı.");
    }

    const baseSlug = slugify(input.businessName) || "isletme";
    const slug = await this.generateUniqueSlug(baseSlug);
    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

    const { business, user } = await this.prisma.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: {
          name: input.businessName,
          slug,
          phone: input.phone,
        },
      });

      const user = await tx.user.create({
        data: {
          businessId: business.id,
          email: input.email,
          passwordHash,
          name: input.ownerName,
          role: "OWNER",
        },
      });

      return { business, user };
    });

    const token = this.signToken({ sub: user.id, businessId: business.id, role: user.role });
    return { token, user: this.toPublicUser(user), business };
  }

  async login(input: LoginInput) {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (!user) {
      throw this.app.httpErrors.unauthorized("E-posta veya şifre hatalı.");
    }

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
      throw this.app.httpErrors.unauthorized("E-posta veya şifre hatalı.");
    }

    const business = await this.prisma.business.findUniqueOrThrow({ where: { id: user.businessId } });
    const token = this.signToken({ sub: user.id, businessId: user.businessId, role: user.role });
    return { token, user: this.toPublicUser(user), business };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const business = await this.prisma.business.findUniqueOrThrow({ where: { id: user.businessId } });
    return { user: this.toPublicUser(user), business };
  }

  async updateMe(userId: string, input: UpdateMeInput) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const data: { name: string; email?: string } = { name: input.name };

    if (input.email && input.email !== user.email) {
      if (!input.currentPassword) {
        throw this.app.httpErrors.badRequest("E-posta değiştirmek için mevcut şifrenizi girin.");
      }
      const valid = await bcrypt.compare(input.currentPassword, user.passwordHash);
      if (!valid) {
        throw this.app.httpErrors.unauthorized("Şifreniz hatalı.");
      }
      const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
      if (existing && existing.id !== userId) {
        throw this.app.httpErrors.conflict("Bu e-posta adresi zaten kullanılıyor.");
      }
      data.email = input.email;
    }

    const updated = await this.prisma.user.update({ where: { id: userId }, data });
    return this.toPublicUser(updated);
  }

  private async generateUniqueSlug(base: string): Promise<string> {
    let slug = base;
    let suffix = 1;
    while (await this.prisma.business.findUnique({ where: { slug } })) {
      suffix += 1;
      slug = `${base}-${suffix}`;
    }
    return slug;
  }

  private signToken(payload: { sub: string; businessId: string; role: "OWNER" | "STAFF" }) {
    return this.app.jwt.sign(payload);
  }

  private toPublicUser(user: { id: string; email: string; name: string; role: string; businessId: string }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      businessId: user.businessId,
    };
  }
}
