import {Injectable} from "@angular/core";
import {environment} from "../../environments/environment";
import {HttpClient} from "@angular/common/http";
import {map, Observable} from "rxjs";
import {OxResponse} from "./response/OxResponse";
import {
  DeviceInstance,
  DeviceInstanceCodec,
  DeviceTemplate,
  DeviceTemplateCodec,
  LifeCycle,
  ProductBasic,
  ProductBasicCodec,
  ProductFirmware,
  ProductFirmwareCodec,
  ProductFirmwareInstance,
  ProductFirmwareInstanceCodec,
  ProductInstance,
  ProductInstanceCodec,
  ProductManual,
  ProductManualCodec,
  ProductController,
  ProductControllerCodec,
  ProductWizard,
  ProductWizardCodec,
  Oauth2Configuration,
  Oauth2ConfigurationCodec,
  NamespaceDefinition,
  NamespaceDefinitionCodec, DeviceDefinition, DeviceDefinitionCodec, DeviceType, ServiceDefinition,
  ServiceDefinitionCodec, ActionDefinition, ActionDefinitionCodec, EventDefinition, EventDefinitionCodec,
  PropertyDefinition, PropertyDefinitionCodec, FormatDefinition, FormatDefinitionCodec, UnitDefinition,
  UnitDefinitionCodec, ActionType, ServiceType, EventType, FormatType, PropertyType, UnitType, TemplateSummary,
  TemplateSummaryCodec
} from '@openxiot/xiot-core-spec-ts';
import {OSSUpload} from '../typedef/define/upload/OSSUpload';
import {OSSUploadCodec} from '../typedef/codec/upload/OSSUploadCodec';
import {Organization, OrganizationMember} from '../typedef/define/developer/Organization';
import {OrganizationCodec, OrganizationMemberCodec} from '../typedef/codec/developer/OrganizationCodec';
import {Statistic} from '../typedef/define/statistic/Statistic';
import {StatisticCodec} from '../typedef/codec/statistic/StatisticCodec';
import {FirmwareUploadToken} from '../typedef/define/product/FirmwareUploadToken';
import {FirmwareUploadTokenCodec} from '../typedef/codec/product/FirmwareUploadTokenCodec';

@Injectable({providedIn: 'root'})
export class MainService {
  private server: string = environment.server;
  private account: string = environment.account;
  private storage: string = environment.storage;

  constructor(
    private http: HttpClient
  ) {
  }

  getDeveloperPlatforms(): Observable<Oauth2Configuration[]> {
    return this.http
      .get<OxResponse>(`${this.account}/developer/platform/all`)
      .pipe(map(response => Oauth2ConfigurationCodec.decodeArray(response.data)));
  }

  /**------------------------------------------------------------------------------------------------
   * 统计数据
   *------------------------------------------------------------------------------------------------*/
  getStatistic(): Observable<Statistic> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/statistic`)
      .pipe(map(response => StatisticCodec.decode(response.data)));
  }

  /**------------------------------------------------------------------------------------------------
   * 动态判断：如果有开发组，就访问开发组可见数据；如果没有，就只访问公开的信息
   *------------------------------------------------------------------------------------------------*/
  getAllNamespaces(organization: Organization): Observable<NamespaceDefinition[]> {
    if (organization.id.length === 0) {
      return this.getPublicNamespaces();
    } else {
      return this.getVisibleNamespaces(organization.id);
    }
  }

  getAllProducts(organization: Organization | undefined): Observable<ProductBasic[]> {
    if (!organization) {
      return this.getPublicProducts();
    } else {
      return this.getVisibleProducts(organization.id);
    }
  }

  /**------------------------------------------------------------------------------------------------
   * 开发组
   *------------------------------------------------------------------------------------------------*/
  createOrganization(organizationId: string, name: string): Observable<void> {
    console.log(`addOrganization: ${organizationId}/${name}`);
    return this.http
      .post(`${this.account}/developer/organization/one/${organizationId}`, {name})
      .pipe(map(() => undefined));
  }

  removeOrganization(organizationId: string): Observable<void> {
    console.log(`removeOrganization: ${organizationId}`);
    return this.http
      .delete(`${this.account}/developer/organization/one/${organizationId}`)
      .pipe(map(() => undefined));
  }

  updateOrganizationName(organizationId: string, name: string): Observable<void> {
    console.log(`updateOrganizationName: ${organizationId} => ${name}`);
    return this.http
      .put(`${this.account}/developer/organization/one/${organizationId}`, {name: name})
      .pipe(map(() => undefined));
  }

  addOrganizationMember(organizationId: string, member: OrganizationMember) {
    console.log(`addOrganizationMember: ${organizationId} => ${member}`);
    return this.http
      .post(`${this.account}/developer/organization/member/${organizationId}`, OrganizationMemberCodec.encode(member))
      .pipe(map(() => undefined));
  }

  getOrganization(organizationId: string): Observable<Organization> {
    console.log(`getOrganization: ${organizationId}`);
    return this.http
      .get<OxResponse>(`${this.account}/developer/organization/one/${organizationId}`)
      .pipe(map(response => OrganizationCodec.decode(response.data)));
  }

  getOrganizations(): Observable<Organization[]> {
    return this.http
      .get<OxResponse>(`${this.account}/developer/organization/many`)
      .pipe(map(response => OrganizationCodec.decodeArray(response.data)));
  }

  getAllOrganizations(): Observable<Organization[]> {
    return this.http
      .get<OxResponse>(`${this.account}/developer/organization/all`)
      .pipe(map(response => OrganizationCodec.decodeArray(response.data)));
  }

  /**------------------------------------------------------------------------------------------------
   * 产品规范
   *------------------------------------------------------------------------------------------------*/
  createNamespace(namespace: NamespaceDefinition): Observable<void> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/spec/namespace/one`, NamespaceDefinitionCodec.encode(namespace))
      .pipe(map(() => undefined));
  }

  deleteNamespace(namespace: string): Observable<void> {
    const params = {
      namespace: namespace,
    }
    return this.http
      .delete<OxResponse>(`${this.server}/v1/spec/namespace/one`, {params})
      .pipe(map(() => undefined));
  }

  updateSpecNamespace(namespace: NamespaceDefinition): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/spec/namespace/one`, NamespaceDefinitionCodec.encode(namespace))
      .pipe(map(() => undefined));
  }

  getSpecNamespace(namespace: string): Observable<NamespaceDefinition> {
    const params = {
      namespace: namespace,
    }
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/namespace/one`, {params})
      .pipe(map(response => NamespaceDefinitionCodec.decode(response.data)));
  }

  private getVisibleNamespaces(organization: string): Observable<NamespaceDefinition[]> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/namespace/visible/${organization}`)
      .pipe(map(response => NamespaceDefinitionCodec.decodeArray(response.data)));
  }

  private getPublicNamespaces(): Observable<NamespaceDefinition[]> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/namespace/public`)
      .pipe(map(response => NamespaceDefinitionCodec.decodeArray(response.data)));
  }

  getSpecNamespaces(): Observable<NamespaceDefinition[]> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/namespace/all`)
      .pipe(map(response => NamespaceDefinitionCodec.decodeArray(response.data)));
  }

  // device

  createDeviceDefinition(def: DeviceDefinition): Observable<void> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/spec/device/one`, DeviceDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  deleteDeviceDefinition(type: DeviceType): Observable<void> {
    return this.http
      .delete<OxResponse>(`${this.server}/v1/spec/device/one/${type.toString()}`)
      .pipe(map(() => undefined));
  }

  updateDeviceDefinition(def: DeviceDefinition): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/spec/device/one`, DeviceDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  getDeviceDefinition(type: string): Observable<DeviceDefinition> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/device/one/${type}`)
      .pipe(map(response => DeviceDefinitionCodec.decode(response.data)));
  }

  getDeviceDefinitions(ns: string): Observable<DeviceDefinition[]> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/device/many/${ns}`)
      .pipe(map(response => DeviceDefinitionCodec.decodeArray(response.data)));
  }

  // service

  createServiceDefinition(def: ServiceDefinition): Observable<void> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/spec/service/one`, ServiceDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  deleteServiceDefinition(type: ServiceType): Observable<void> {
    return this.http
      .delete<OxResponse>(`${this.server}/v1/spec/service/one/${type.toString()}`)
      .pipe(map(() => undefined));
  }

  updateServiceDefinition(def: ServiceDefinition): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/spec/service/one`, ServiceDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  getServiceDefinition(type: string): Observable<ServiceDefinition> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/service/one/${type}`)
      .pipe(map(response => ServiceDefinitionCodec.decode(response.data)));
  }

  getServiceDefinitions(ns: string): Observable<ServiceDefinition[]> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/service/many/${ns}`)
      .pipe(map(response => ServiceDefinitionCodec.decodeArray(response.data)));
  }

  // action

  createActionDefinition(def: ActionDefinition): Observable<void> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/spec/action/one`, ActionDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  deleteActionDefinition(type: ActionType): Observable<void> {
    return this.http
      .delete<OxResponse>(`${this.server}/v1/spec/action/one/${type.toString()}`)
      .pipe(map(() => undefined));
  }

  updateActionDefinition(def: ActionDefinition): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/spec/action/one`, ActionDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  getActionDefinition(type: string): Observable<ActionDefinition> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/action/one/${type}`)
      .pipe(map(response => ActionDefinitionCodec.decode(response.data)));
  }

  getActionDefinitions(ns: string): Observable<ActionDefinition[]> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/action/many/${ns}`)
      .pipe(map(response => ActionDefinitionCodec.decodeArray(response.data)));
  }

  // event

  createEventDefinition(def: EventDefinition): Observable<void> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/spec/event/one`, EventDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  deleteEventDefinition(type: EventType): Observable<void> {
    return this.http
      .delete<OxResponse>(`${this.server}/v1/spec/event/one/${type.toString()}`)
      .pipe(map(() => undefined));
  }

  updateEventDefinition(def: EventDefinition): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/spec/event/one`, EventDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  getEventDefinition(type: string): Observable<EventDefinition> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/event/one/${type}`)
      .pipe(map(response => EventDefinitionCodec.decode(response.data)));
  }

  getEventDefinitions(ns: string): Observable<EventDefinition[]> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/event/many/${ns}`)
      .pipe(map(response => EventDefinitionCodec.decodeArray(response.data)));
  }

  // property
  createPropertyDefinition(def: PropertyDefinition): Observable<void> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/spec/property/one`, PropertyDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  deletePropertyDefinition(type: PropertyType): Observable<void> {
    return this.http
      .delete<OxResponse>(`${this.server}/v1/spec/property/one/${type.toString()}`)
      .pipe(map(() => undefined));
  }

  updatePropertyDefinition(def: PropertyDefinition): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/spec/property/one`, PropertyDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  getPropertyDefinition(type: string): Observable<PropertyDefinition> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/property/one/${type}`)
      .pipe(map(response => PropertyDefinitionCodec.decode(response.data)));
  }

  getPropertyDefinitions(ns: string): Observable<PropertyDefinition[]> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/property/many/${ns}`)
      .pipe(map(response => PropertyDefinitionCodec.decodeArray(response.data)));
  }

  // format
  createFormatDefinition(def: FormatDefinition): Observable<void> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/spec/format/one`, FormatDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  createFormatDefinitions(defs: FormatDefinition[]): Observable<void> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/spec/format/many`, FormatDefinitionCodec.encodeArray(defs))
      .pipe(map(() => undefined));
  }

  deleteFormatDefinition(type: FormatType): Observable<void> {
    return this.http
      .delete<OxResponse>(`${this.server}/v1/spec/format/one/${type.toString()}`)
      .pipe(map(() => undefined));
  }

  updateFormatDefinition(def: FormatDefinition): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/spec/format/one`, FormatDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  getFormatDefinition(type: string): Observable<FormatDefinition> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/format/one/${type}`)
      .pipe(map(response => FormatDefinitionCodec.decode(response.data)));
  }

  getFormatDefinitions(ns: string): Observable<FormatDefinition[]> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/format/many/${ns}`)
      .pipe(map(response => FormatDefinitionCodec.decodeArray(response.data)));
  }

  // unit
  createUnitDefinition(def: UnitDefinition): Observable<void> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/spec/unit/one`, UnitDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  deleteUnitDefinition(type: UnitType): Observable<void> {
    return this.http
      .delete<OxResponse>(`${this.server}/v1/spec/unit/one/${type.toString()}`)
      .pipe(map(() => undefined));
  }

  updateUnitDefinition(def: UnitDefinition): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/spec/unit/one`, UnitDefinitionCodec.encode(def))
      .pipe(map(() => undefined));
  }

  getUnitDefinition(type: string): Observable<UnitDefinition> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/format/one/${type}`)
      .pipe(map(response => UnitDefinitionCodec.decode(response.data)));
  }

  getUnitDefinitions(ns: string): Observable<UnitDefinition[]> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/spec/unit/many/${ns}`)
      .pipe(map(response => UnitDefinitionCodec.decodeArray(response.data)));
  }

  /**------------------------------------------------------------------------------------------------
   * 产品模板
   *------------------------------------------------------------------------------------------------*/

  createTemplate(template: DeviceTemplate): Observable<void> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/template/one`, DeviceTemplateCodec.encode(template))
      .pipe(map(() => undefined));
  }

  removeTemplate(type: string): Observable<void> {
    return this.http
      .delete<OxResponse>(`${this.server}/v1/template/one/${type}`)
      .pipe(map(() => undefined));
  }

  updateTemplate(template: DeviceTemplate): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/template/one`, DeviceTemplateCodec.encode(template))
      .pipe(map(() => undefined));
  }

  /**
   * 读取产品模板列表
   */
  getTemplates(ns: string): Observable<TemplateSummary[]> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/template/many/${ns}`)
      .pipe(map(response => TemplateSummaryCodec.decodeArray(response.data)));
  }

  /**
   * 读取产品模板
   */
  getTemplate(type: string): Observable<DeviceTemplate> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/template/one/${type}`)
      .pipe(map(response => DeviceTemplateCodec.decode(response.data)));
  }

  // /**
  //  * 读取产品列表
  //  */
  // getProductsV1(organizationCode: string, pageNum: number, pageSize: number): Observable<JoyProductsV1> {
  //   const params = {
  //     organizationCode: organizationCode,
  //     pageNum: pageNum,
  //     pageSize: pageSize
  //   }
  //   return this.http
  //     .get<JoyResponse>(`${this.server}/v1/product/list`, {params})
  //     .pipe(map(response => JoyProductsV1Codec.decode(response.data)));
  // }
  //
  // /**
  //  * 读取产品信息
  //  */
  // getProductV1(organizationCode: string, productId: string): Observable<JoyProductV1> {
  //   const params = {
  //     organizationCode: organizationCode,
  //     productId: productId,
  //   }
  //   return this.http
  //     .get<JoyResponse>(`${this.server}/v1/product`, {params})
  //     .pipe(map(response => JoyProductV1Codec.decode(response.data)));
  // }

  /**------------------------------------------------------------------------------------------------
   * 产品（基本信息、配网引导、功能、控制页、固件、手册）
   *------------------------------------------------------------------------------------------------*/

  // /**
  //  * 读取产品列表
  //  */
  // getFullProducts(organizationCode: string, pageIndex: number, pageSize: number): Observable<JoyProducts> {
  //   const params = {
  //     organization: organizationCode,
  //     index: pageIndex,
  //     size: pageSize
  //   }
  //   return this.http
  //     .get<OxResponse>(`${this.server}/v1/product/full/all`, {params})
  //     .pipe(map(response => JoyProductsCodec.decode(response.data)));
  // }

  /**------------------------------------------------------------------------------------------------
   * 产品基本信息
   *------------------------------------------------------------------------------------------------*/

  /**
   * 读取公开产品列表
   */
  private getPublicProducts(): Observable<ProductBasic[]> {
    console.log('getPublicProducts');
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/basic/public`)
      .pipe(map(response => ProductBasicCodec.decodeArray(response.data)));
  }

  /**
   * 读取组织可见的产品列表
   */
  private getVisibleProducts(organization: string): Observable<ProductBasic[]> {
    console.log('getVisibleProducts: ', organization);
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/basic/visible/${organization}`)
      .pipe(map(response => ProductBasicCodec.decodeArray(response.data)));
  }

  /**
   * 创建产品基本信息
   */
  createProduct(product: ProductBasic): Observable<Number> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/product/basic/one`, ProductBasicCodec.encode(product))
      .pipe(map(response => response.data.id));
  }

  /**
   * 删除产品基本信息
   */
  deleteProduct(orgId: string, productId: string): Observable<void> {
    const params = {
      organizationId: orgId,
      productId: productId,
    }
    return this.http
      .delete<OxResponse>(`${this.server}/v1/product/basic/one`, {params})
      .pipe(map(() => undefined));
  }

  /**
   * 修改产品基本信息
   */
  updateProduct(product: ProductBasic): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/product/basic/one`, ProductBasicCodec.encode(product))
      .pipe(map(() => undefined));
  }

  /**
   * 读取产品基本信息
   */
  getProduct(productId: number): Observable<ProductBasic> {
    const params = {
      productId: productId,
    }
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/basic/one`, {params})
      .pipe(map(response => ProductBasicCodec.decode(response.data)));
  }

  /**
   * 申请上线（开发者），取消上线申请（开发者）， 批准上线（管理员，或QA）
   */
  setProductLifecycle(productId: string, lifecycle: LifeCycle): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/product/basic/one/lifecycle/${productId}/${lifecycle.toString()}`, {})
      .pipe(map(() => undefined));
  }

  /**------------------------------------------------------------------------------------------------
   * 产品配网引导
   *------------------------------------------------------------------------------------------------*/

  /**
   * 修改产品配网引导
   */
  updateProductWizard(productId: string, wizard: ProductWizard): Observable<void> {
    const body = {
      productId: productId,
      wizard: ProductWizardCodec.encode(wizard)
    }

    return this.http
      .put<OxResponse>(`${this.server}/v1/product/wizard`, body)
      .pipe(map(() => undefined));
  }

  /**
   * 读取产品配网引导
   */
  getProductWizard(productId: string): Observable<ProductWizard> {
    const params = {
      productId: productId,
    }
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/wizard`, {params})
      .pipe(map(response => ProductWizardCodec.decode(response.data)));
  }

  /**
   * 申请上线（开发者），取消上线申请（开发者）， 批准上线（管理员，或QA）
   */
  setProductWizardLifecycle(productId: string, lifecycle: LifeCycle): Observable<void> {
    const body = {
      productId: productId,
    }
    return this.http
      .put<OxResponse>(`${this.server}/v1/product/wizard/lifecycle/${lifecycle.toString()}`, body)
      .pipe(map(() => undefined));
  }

  /**------------------------------------------------------------------------------------------------
   * 产品功能
   *------------------------------------------------------------------------------------------------*/

  /**
   * 读取产品功能版本
   */
  getProductInstances(productId: string): Observable<ProductInstance[]> {
    const params = {
      productId: productId,
    }
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/instance/many`, {params})
      .pipe(map(response => ProductInstanceCodec.decodeArray(response.data)));
  }

  /**
   * 创建产品功能版本
   */
  createProductInstance(instance: DeviceInstance): Observable<void> {
    const x = DeviceInstanceCodec.encode(instance);
    console.log('type: ' + instance.type.toString());
    console.log(x);

    return this.http
      .post<OxResponse>(`${this.server}/v1/product/instance/one`, DeviceInstanceCodec.encode(instance))
      .pipe(map(() => undefined));
  }

  /**
   * 删除产品功能版本
   */
  deleteProductInstance(type: string): Observable<void> {
    return this.http
      .delete<OxResponse>(`${this.server}/v1/product/instance/one/${type}`)
      .pipe(map(() => undefined));
  }

  /**
   * 修改产品功能版本
   */
  updateProductInstance(instance: DeviceInstance): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/product/instance/one`, DeviceInstanceCodec.encode(instance))
      .pipe(map(() => undefined));
  }

  /**
   * 读取产品功能版本
   */
  getProductInstance(type: string): Observable<DeviceInstance> {
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/instance/one/${type}`)
      .pipe(map(response => DeviceInstanceCodec.decode(response.data)));
  }

  /**
   * 申请上线（开发者），取消上线申请（开发者）， 批准上线（管理员，或QA）
   */
  setProductInstanceLifecycle(type: string, lifecycle: LifeCycle): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/product/instance/one/lifecycle/${type}/${lifecycle.toString()}`, {})
      .pipe(map(() => undefined));
  }

  /**------------------------------------------------------------------------------------------------
   * 产品控制页
   *------------------------------------------------------------------------------------------------*/

  /**
   * 创建产品控制页
   */
  createProductController(controller: ProductController): Observable<void> {
    return this.http
      .post<OxResponse>(`${this.server}/v1/product/controller/one`, ProductControllerCodec.encode(controller))
      .pipe(map(() => undefined));
  }

  /**
   * 修改产品控制页
   */
  updateProductController(controller: ProductController): Observable<void> {
    return this.http
      .put<OxResponse>(`${this.server}/v1/product/controller/one`, ProductControllerCodec.encode(controller))
      .pipe(map(() => undefined));
  }

  /**
   * 删除产品控制页
   */
  deleteProductController(instance: string, category: string, versionCode: number): Observable<void> {
    const params = {
      instance: instance,
      category: category,
      versionCode: versionCode
    }
    return this.http
      .delete<OxResponse>(`${this.server}/v1/product/controller/one`, {params})
      .pipe(map(() => undefined));
  }

  /**
   * 读取产品控制页列表（按产品）
   */
  getProductControllers(productId: string): Observable<ProductController[]> {
    const params = {
      productId: productId,
    }
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/controller/many`, {params})
      .pipe(map(response => ProductControllerCodec.decodeArray(response.data)));
  }

  /**
   * 读取产品控制页列表（按设备功能版本）
   */
  getProductControllersByInstance(instance: string): Observable<ProductController[]> {
    const params = {
      instance: instance,
    }
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/controller/many`, {params})
      .pipe(map(response => ProductControllerCodec.decodeArray(response.data)));
  }

  /**
   * 申请上线（开发者），取消上线申请（开发者）， 批准上线（管理员，或QA）
   */
  setProductControllerLifecycle(instance: string, category: string, versionCode: number, lifecycle: LifeCycle): Observable<void> {
    const body = {
      instance: instance,
      category: category,
      version: {
        code: versionCode
      }
    }
    return this.http
      .put<OxResponse>(`${this.server}/v1/product/controller/one/lifecycle/${lifecycle.toString()}`, body)
      .pipe(map(() => undefined));
  }

  /**------------------------------------------------------------------------------------------------
   * 产品固件
   *------------------------------------------------------------------------------------------------*/

  /**
   * 创建产品固件
   */
  createProductFirmware(productId: string, firmware: ProductFirmware): Observable<void> {
    const body = {
      productId: productId,
      firmware: ProductFirmwareCodec.encode(firmware),
    };

    return this.http
      .post<OxResponse>(`${this.server}/v1/product/firmware/group/one`, body)
      .pipe(map(() => undefined));
  }

  /**
   * 删除产品固件
   */
  deleteProductFirmware(productId: string, firmwareName: string): Observable<void> {
    const params = {
      productId: productId,
      name: firmwareName
    }
    return this.http
      .delete<OxResponse>(`${this.server}/v1/product/firmware/group/one`, {params})
      .pipe(map(() => undefined));
  }

  /**
   * 修改产品固件
   */
  updateProductFirmware(productId: string, firmware: ProductFirmware): Observable<void> {
    const body = {
      productId: productId,
      firmware: ProductFirmwareCodec.encode(firmware),
    };

    return this.http
      .put<OxResponse>(`${this.server}/v1/product/firmware/group/one`, body)
      .pipe(map(() => undefined));
  }

  /**
   * 读取产品固件
   */
  getProductFirmwares(productId: string): Observable<ProductFirmware[]> {
    const params = {
      productId: productId,
    }
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/firmware/group/all`, {params})
      .pipe(map(response => ProductFirmwareCodec.decodeArray(response.data.firmwares)));
  }

  /**------------------------------------------------------------------------------------------------
   * 产品固件实例
   *------------------------------------------------------------------------------------------------*/

  /**
   * 创建产品固件实例
   */
  createProductFirmwareInstance(productId: string, firmwareName: string, instance: ProductFirmwareInstance): Observable<ProductFirmwareInstance> {
    const body = {
      productId: productId,
      name: firmwareName,
      instance: this.encodeFirmwareInstance(instance)
    };

    return this.http
      .post<OxResponse>(`${this.server}/v1/product/firmware/version/one`, body)
      .pipe(map(response => this.decodeFirmwareInstance(response.data)));
  }

  /**
   * 删除产品固件实例
   */
  deleteProductFirmwareInstance(productId: string, firmwareName: string, versionCode: number): Observable<void> {
    const params = {
      productId: productId,
      name: firmwareName,
      versionCode: versionCode
    }
    return this.http
      .delete<OxResponse>(`${this.server}/v1/product/firmware/version/one`, {params})
      .pipe(map(() => undefined));
  }

  /**
   * 修改产品固件实例
   */
  updateProductFirmwareInstance(productId: string, firmwareName: string, instance: ProductFirmwareInstance): Observable<void> {
    const body = {
      productId: productId,
      name: firmwareName,
      instance: this.encodeFirmwareInstance(instance)
    };

    return this.http
      .put<OxResponse>(`${this.server}/v1/product/firmware/version/one`, body)
      .pipe(map(() => undefined));
  }

  /**
   * 读取产品固件实例
   */
  getProductFirmwareInstances(productId: string, firmwareName: string): Observable<ProductFirmwareInstance[]> {
    const params = {
      productId: productId,
      name: firmwareName,
    }
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/firmware/version/all`, {params})
      .pipe(map(response => (response.data[firmwareName] || []).map((item: any) => this.decodeFirmwareInstance(item))));
  }

  private encodeFirmwareInstance(instance: ProductFirmwareInstance): any {
    const encoded = ProductFirmwareInstanceCodec.encode(instance);
    const simple = instance.simple as (typeof instance.simple & { sha256?: string; releaseNote?: string }) | null;
    if (encoded.simple) {
      if (simple?.sha256 !== undefined) {
        encoded.simple.sha256 = simple.sha256;
      }
      if (simple?.releaseNote !== undefined) {
        encoded.simple.releaseNote = simple.releaseNote;
      }
    }
    return encoded;
  }

  private decodeFirmwareInstance(raw: any): ProductFirmwareInstance {
    const instance = ProductFirmwareInstanceCodec.decode(raw);
    if (instance.simple && raw?.simple) {
      const simple = instance.simple as typeof instance.simple & { sha256?: string; releaseNote?: string };
      if (raw.simple.sha256 !== undefined) {
        simple.sha256 = raw.simple.sha256;
      }
      if (raw.simple.releaseNote !== undefined) {
        simple.releaseNote = raw.simple.releaseNote;
      }
    }
    return instance;
  }

  /**
   * 申请上线（开发者），取消上线申请（开发者）， 批准上线（管理员，或QA）
   */
  setProductFirmwareInstanceLifecycle(productId: string, firmwareName: string, code: number, lifecycle: LifeCycle): Observable<void> {
    const body = {
      productId: productId,
      name: firmwareName,
      version: {
        code: code
      }
    }
    return this.http
      .put<OxResponse>(`${this.server}/v1/product/firmware/version/lifecycle/${lifecycle.toString()}`, body)
      .pipe(map(() => undefined));
  }

  /**------------------------------------------------------------------------------------------------
   * 产品固件上传Token
   *------------------------------------------------------------------------------------------------*/

  /**
   * 创建产品固件上传Token
   */
  createProductFirmwareUploadToken(productId: string, token: FirmwareUploadToken): Observable<FirmwareUploadToken> {
    const body = {
      productId: productId,
      token: FirmwareUploadTokenCodec.encode(token),
    };

    return this.http
      .post<OxResponse>(`${this.server}/v1/product/firmware/upload-token/one`, body)
      .pipe(map(response => FirmwareUploadTokenCodec.decode(response.data)));
  }

  /**
   * 删除产品固件上传Token
   */
  deleteProductFirmwareUploadToken(productId: string, id: string): Observable<void> {
    const params = {
      productId: productId,
      id: id,
    }
    return this.http
      .delete<OxResponse>(`${this.server}/v1/product/firmware/upload-token/one`, {params})
      .pipe(map(() => undefined));
  }

  /**
   * 修改产品固件上传Token（名称、过期时间）
   */
  updateProductFirmwareUploadToken(productId: string, token: FirmwareUploadToken): Observable<FirmwareUploadToken> {
    const body = {
      productId: productId,
      token: FirmwareUploadTokenCodec.encode(token),
    };

    return this.http
      .put<OxResponse>(`${this.server}/v1/product/firmware/upload-token/one`, body)
      .pipe(map(response => FirmwareUploadTokenCodec.decode(response.data)));
  }

  /**
   * 读取产品固件上传Token
   */
  getProductFirmwareUploadTokens(productId: string): Observable<FirmwareUploadToken[]> {
    const params = {
      productId: productId,
    }
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/firmware/upload-token/all`, {params})
      .pipe(map(response => FirmwareUploadTokenCodec.decodeArray(response.data.tokens)));
  }

  /**------------------------------------------------------------------------------------------------
   * 产品手册
   *------------------------------------------------------------------------------------------------*/

  /**
   * 修改产品手册
   */
  updateProductManual(productId: string, manual: ProductManual): Observable<void> {
    const body = {
      productId: productId,
      manual: ProductManualCodec.encode(manual)
    }

    return this.http
      .put<OxResponse>(`${this.server}/v1/product/manual`, body)
      .pipe(map(() => undefined));
  }

  /**
   * 读取产品配网引导
   */
  getProductManual(productId: string): Observable<ProductManual> {
    const params = {
      productId: productId,
    }
    return this.http
      .get<OxResponse>(`${this.server}/v1/product/manual`, {params})
      .pipe(map(response => ProductManualCodec.decode(response.data)));
  }

  /**
   * 申请上线（开发者），取消上线申请（开发者）， 批准上线（管理员，或QA）
   */
  setProductManualLifecycle(productId: string, lifecycle: LifeCycle): Observable<void> {
    const body = {
      productId: productId,
    }
    return this.http
      .put<OxResponse>(`${this.server}/v1/product/manual/lifecycle/${lifecycle.toString()}`, body)
      .pipe(map(() => undefined));
  }

  /**
   * 申请上线（开发者），取消上线申请（开发者）， 批准上线（管理员，或QA）
   */
  setProductVisibilityLifecycle(productId: string, lifecycle: LifeCycle): Observable<void> {
    const body = {
      productId: productId,
    }
    return this.http
      .put<OxResponse>(`${this.server}/v1/product/visibility/lifecycle/${lifecycle.toString()}`, body)
      .pipe(map(() => undefined));
  }

  /**------------------------------------------------------------------------------------------------
   * 文件上传
   *------------------------------------------------------------------------------------------------*/
  getFileUploadUrl(organizationId: string, classify: string, type: string, filename: string): Observable<OSSUpload> {
    const params = {
      organizationId: organizationId,
      classify: classify,
      type: type,
      filename: filename
    };

    return this.http
      .get<OxResponse>(`${this.storage}/storage/upload/url`, {params})
      .pipe(map(response => OSSUploadCodec.decode(response.data)));
  }

  removeUrl(url: string): Observable<void> {
    const params = {url: url};
    return this.http
      .delete<OxResponse>(`${this.storage}/storage/upload/url`, {params})
      .pipe(map(() => undefined));
  }
}
