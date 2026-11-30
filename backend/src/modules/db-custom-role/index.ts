import { Module } from "@medusajs/framework/utils"
import DbCustomRoleService from "./service"

export const DB_CUSTOM_ROLE_MODULE = "dbCustomRole"

export default Module(DB_CUSTOM_ROLE_MODULE, {
    service: DbCustomRoleService,
})